const {
  withDangerousMod,
  withGradleProperties,
  withMainActivity,
} = require("expo/config-plugins");
const fs = require("node:fs");
const path = require("node:path");

module.exports = (config) => {
  withMainActivity(config, (mod) => {
    // Hand off to Expo's identical centered drawable before Android's system
    // splash transfer times out on a cold Metro load or a slow device.
    const activity = mod.modResults;
    const anchor = "super.onCreate(null)";
    if (!activity.contents.includes("val launchCover =")) {
      if (!activity.contents.includes(anchor)) throw Error("Missing Android launch hook");
      activity.contents = activity.contents.replace(anchor, `${anchor}
    val root = findViewById<android.view.ViewGroup>(android.R.id.content)
    val launchCover = android.view.View(this).apply {
      setBackgroundResource(R.drawable.ic_launcher_background)
    }
    root.addView(launchCover, -1, -1)
    val observer = object : android.view.ViewTreeObserver.OnPreDrawListener {
      override fun onPreDraw(): Boolean {
        if (root.findViewWithTag<android.view.View>("toolnest-splash-ready") != null) {
          root.viewTreeObserver.removeOnPreDrawListener(this)
          root.removeView(launchCover)
        }
        return true
      }
    }
    root.viewTreeObserver.addOnPreDrawListener(observer)
    root.postDelayed({
      if (root.viewTreeObserver.isAlive) root.viewTreeObserver.removeOnPreDrawListener(observer)
      root.removeView(launchCover)
    }, 12000)
    expo.modules.splashscreen.SplashScreenManager.hide()`);
    }
    return mod;
  });
  withGradleProperties(config, (mod) => {
    for (const [key, value] of Object.entries({
      "android.minSdkVersion": "29",
      "android.targetSdkVersion": "37",
      "android.compileSdkVersion": "37",
      // Persist the release optimizer settings when Expo regenerates android/.
      "android.enableMinifyInReleaseBuilds": "true",
      "android.enableShrinkResourcesInReleaseBuilds": "true",
    })) {
      mod.modResults = mod.modResults.filter((item) => item.key !== key);
      mod.modResults.push({ type: "property", key, value });
    }
    return mod;
  });
  // Metro needs network access in debug builds only.
  return withDangerousMod(config, [
    "android",
    (mod) => {
      const dir = path.join(
        mod.modRequest.platformProjectRoot,
        "app/src/release",
      );
      fs.mkdirSync(dir, { recursive: true });
      // Android 12+ treats device migration separately from cloud backup.
      const xml = path.join(dir, "res/xml");
      fs.mkdirSync(xml, { recursive: true });
      const exclusions = ["root", "file", "database", "sharedpref", "external"]
        .map((domain) => `    <exclude domain="${domain}" path="."/>`)
        .join("\n");
      fs.writeFileSync(
        path.join(xml, "toolnest_extraction_rules.xml"),
        `<data-extraction-rules>
  <cloud-backup>
${exclusions}
  </cloud-backup>
  <device-transfer>
${exclusions}
  </device-transfer>
</data-extraction-rules>`,
      );
      fs.writeFileSync(
        path.join(dir, "AndroidManifest.xml"),
        `<manifest xmlns:android="http://schemas.android.com/apk/res/android" xmlns:tools="http://schemas.android.com/tools">
  <uses-permission android:name="android.permission.INTERNET" tools:node="remove"/>
  <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" tools:node="remove"/>
  <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" tools:node="remove"/>
  <application android:dataExtractionRules="@xml/toolnest_extraction_rules"/>
</manifest>`,
      );
      return mod;
    },
  ]);
};
