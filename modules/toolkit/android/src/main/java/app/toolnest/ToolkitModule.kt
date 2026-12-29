package app.toolnest

import android.content.ContentValues
import android.graphics.*
import android.graphics.pdf.PdfDocument
import android.graphics.pdf.PdfRenderer
import android.net.Uri
import android.os.ParcelFileDescriptor
import android.provider.MediaStore
import android.text.StaticLayout
import android.text.TextPaint
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

class ToolkitModule : Module() {
  private val context get() = requireNotNull(appContext.reactContext)

  private fun local(uri: String): File {
    val file = File(requireNotNull(Uri.parse(uri).path)).canonicalFile
    require(listOf(context.filesDir, context.cacheDir).any {
      file.path.startsWith(it.canonicalPath + File.separator)
    })
    return file
  }

  // Sample during decoding, before allocating the bitmap. ImageDecoder applies EXIF rotation.
  private fun decode(uri: String, edge: Int): Bitmap =
    ImageDecoder.decodeBitmap(ImageDecoder.createSource(local(uri))) { decoder, info, _ ->
      decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
      val w = info.size.width
      val h = info.size.height
      val ratio = minOf(1.0, edge.toDouble() / maxOf(w,h))
      decoder.setTargetSize(maxOf(1,(w*ratio).toInt()), maxOf(1,(h*ratio).toInt()))
    }

  private fun save(bitmap: Bitmap, dest: String, quality: Int) {
    local(dest).outputStream().buffered().use {
      val format = if (dest.endsWith(".png")) Bitmap.CompressFormat.PNG else Bitmap.CompressFormat.JPEG
      check(bitmap.compress(format, quality, it))
    }
  }

  override fun definition() = ModuleDefinition {
    Name("Toolkit")

    AsyncFunction("importFile") { uri: String, dest: String, limit: Int ->
      val source = Uri.parse(uri)
      require(source.scheme == "content")
      var bytes = 0
      requireNotNull(context.contentResolver.openInputStream(source)).use { input ->
        local(dest).outputStream().use { output ->
          val buffer = ByteArray(65536)
          while (true) {
            val n = input.read(buffer)
            if (n < 0) break
            bytes += n
            require(bytes <= limit) { "Selection exceeds the size limit." }
            output.write(buffer, 0, n)
          }
        }
      }
      require(bytes > 0) { "This file is empty." }
      bytes
    }

    AsyncFunction("download") { uri: String, mime: String ->
      val file = local(uri)
      val resolver = context.contentResolver
      val values = ContentValues().apply {
        put(MediaStore.MediaColumns.DISPLAY_NAME, file.name)
        put(MediaStore.MediaColumns.MIME_TYPE, mime)
        put(MediaStore.MediaColumns.IS_PENDING, 1)
      }
      val target = requireNotNull(resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values))
      try {
        requireNotNull(resolver.openOutputStream(target)).use { out -> file.inputStream().use { it.copyTo(out) } }
        values.clear()
        values.put(MediaStore.MediaColumns.IS_PENDING, 0)
        check(resolver.update(target, values, null, null) == 1)
      } catch (e: Exception) {
        resolver.delete(target, null, null)
        throw e
      }
    }

    AsyncFunction("render") { uri: String, dest: String, page: Int ->
      ParcelFileDescriptor.open(local(uri), ParcelFileDescriptor.MODE_READ_ONLY).use { fd ->
        PdfRenderer(fd).use { pdf ->
          pdf.openPage(page).use { p ->
            val scale = 1440.0 / maxOf(p.width,p.height)
            val image = Bitmap.createBitmap(maxOf(1,(scale*p.width).toInt()), maxOf(1,(scale*p.height).toInt()), Bitmap.Config.ARGB_8888)
            try {
              image.eraseColor(Color.WHITE)
              p.render(image, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
              save(image,dest,90)
            } finally { image.recycle() }
          }
          pdf.pageCount
        }
      }
    }

    AsyncFunction("edit") { uri: String, dest: String, op: String, edge: Int, quality: Int ->
      val src = decode(uri,edge)
      try {
        val matrix = Matrix()
        when (op) {
          "right" -> matrix.setRotate(90f)
          "left" -> matrix.setRotate(-90f)
          "flip" -> matrix.setScale(-1f,1f)
          "vertical" -> matrix.setScale(1f,-1f)
        }
        val ratio = when (op) {
          "square" -> 1.0
          "wide" -> 16.0/9
          "classic" -> 4.0/3
          else -> null
        }
        val w = if (ratio == null) src.width else (src.height*ratio).toInt().coerceIn(1,src.width)
        val h = if (ratio == null) src.height else (src.width/ratio).toInt().coerceIn(1,src.height)
        val result = Bitmap.createBitmap(src,(src.width-w)/2,(src.height-h)/2,w,h,matrix,true)
        try { save(result,dest,quality) } finally { if (result !== src) result.recycle() }
      } finally { src.recycle() }
    }

    AsyncFunction("sample") { uri: String, x: Double, y: Double ->
      val src = decode(uri,1024)
      try {
        val color = src.getPixel((src.width*x).toInt().coerceIn(0,src.width-1), (src.height*y).toInt().coerceIn(0,src.height-1))
        String.format("#%06X", color and 0xffffff)
      } finally { src.recycle() }
    }

    AsyncFunction("createPdf") { inputs: List<String>, dest: String, text: Boolean ->
      val doc = PdfDocument()
      try {
        fun page(index: Int, draw: (Canvas) -> Unit) {
          val p = doc.startPage(PdfDocument.PageInfo.Builder(595,842,index).create())
          try { draw(p.canvas) } finally { doc.finishPage(p) }
        }
        if (text) {
          val body = local(inputs.first()).readText()
          require(body.isNotBlank()) { "No text found." }
          val paint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply { textSize = 12f }
          val layout = StaticLayout.Builder.obtain(body,0,body.length,paint,515).build()
          var line = 0
          var number = 1
          while (line < layout.lineCount) {
            require(number <= 100) { "Text exceeds 100 pages." }
            val top = layout.getLineTop(line)
            do { line++ } while (line < layout.lineCount && layout.getLineBottom(line)-top <= 762)
            page(number++) {
              it.translate(40f,40f)
              it.clipRect(0,0,515,layout.getLineTop(line)-top)
              it.translate(0f,-top.toFloat())
              layout.draw(it)
            }
          }
        } else {
          inputs.forEachIndexed { i, uri ->
            val src = decode(uri,1280)
            try {
              page(i+1) {
                val scale = minOf(555f/src.width,802f/src.height)
                val x = (595-src.width*scale)/2
                val y = (842-src.height*scale)/2
                it.drawBitmap(src,null,RectF(x,y,595-x,842-y),Paint(Paint.FILTER_BITMAP_FLAG))
              }
            } finally { src.recycle() }
          }
        }
        local(dest).outputStream().buffered().use { doc.writeTo(it) }
      } finally { doc.close() }
    }
  }
}
