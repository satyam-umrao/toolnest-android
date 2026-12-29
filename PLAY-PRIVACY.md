# ToolNest Android privacy release checklist

Prepared 25 December 2026 for com.technologies.toolnestai. These are review notes for the publisher. Only publish the standalone privacy.html page.

## Before publication

- Confirm Satyam Umrao (satyamtechlabs) is the correct publisher and support@satyamumrao.in receives requests. Confirm the support retention and deletion commitments with everyone who handles that mailbox.
- Review lib/privacy.json, run `node scripts/privacy-page.cjs` after any edit and publish privacy.html at a stable public HTTPS URL. Test it without signing in and without regional restrictions. Keep the page read-only and enter its URL in Play Console. Avoid trackers and check whether the host logs visitor data.
- Confirm the same policy appears under Settings → Privacy policy. Set the store support address. Update translations and disclosures when practices change.
- Select ages 13–15, 16–17 and 18 and over. Leave Restrict Minor Access off. Answer the separate content rating questionnaire based on the actual tools.
- Check whether each launch market treats any intended users as children. Apply the [Google Play Families requirements](https://support.google.com/googleplay/android-developer/answer/9893335?hl=en) where applicable. Review SDKs, support email handling, age checks and parental consent requirements before enabling each market. The app does not verify age or obtain parental consent.

## Data safety review

- The reviewed Android release operates locally without accounts, ads or an analytics integration found in the app. No reportable collection or sharing appears likely **if** all distributed versions and SDKs match this behavior. Complete the form even for an offline app.
- Recheck the signed release and all versions currently distributed through Play. Inspect the merged permissions, SDK behavior and any indirect transfers. Verify that file selection, sharing, printing, clipboard and export happen only through clear user actions. Do not rely solely on the absence of Internet permission.
- Test on a clean device with disposable files. Check imports, exports, private deletion, the 41st file, older copies, temporary cleanup, bookmarks and clearing app data. Test backup and migration on supported Android versions. A debug build can use Metro and is unsuitable for evaluating release networking.
- Reassess before adding accounts, ads, remote processing, telemetry, online support forms or new permissions. Update the form and policy before rollout and implement required consent and deletion flows.

## Regional review

For each launch market, document the responsible entity, age rules, required languages, applicable privacy laws, lawful grounds, rights request deadlines, security and incident procedures. Include email support, website logs, processing countries, vendors, retention schedules and international transfer safeguards. Confirm any required local contacts or representatives with qualified counsel. Keep unreviewed markets pending.

## References

- [Google Play user data](https://support.google.com/googleplay/android-developer/answer/10144311?hl=en)
- [Google Play Data safety](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en)
- [Google Play audience settings](https://support.google.com/googleplay/android-developer/answer/9867159?hl=en)
- [Android backup and migration](https://developer.android.com/about/versions/12/behavior-changes-12)
- [European Commission data protection obligations](https://commission.europa.eu/law/law-topic/data-protection/information-business-and-organisations/obligations_en)
- [UK ICO privacy information](https://ico.org.uk/for-the-public/your-right-to-be-informed-if-your-personal-data-is-being-used/)
- [California privacy law applicability](https://cppa.ca.gov/pdf/business_comply)
