/**
 * ChiaBill email webhook.
 * Deploy as Web App: Execute as Me; Who has access: Anyone.
 * Script Properties: HOOK_SECRET = MAIL_WEBHOOK_SECRET configured on Render.
 */
function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: "Empty request body" });
    }

    const data = JSON.parse(e.postData.contents);
    const secret = PropertiesService.getScriptProperties().getProperty("HOOK_SECRET");

    if (!secret || !data.token || data.token !== secret) {
      return jsonResponse({ ok: false, error: "Unauthorized" });
    }

    const to = String(data.to || "").trim();
    const subject = String(data.subject || "").trim();
    const body = String(data.text || "");

    if (!to || !subject || !body) {
      return jsonResponse({ ok: false, error: "Missing to, subject or text" });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to)) {
      return jsonResponse({ ok: false, error: "Invalid recipient email" });
    }

    MailApp.sendEmail({
      to: to,
      subject: subject,
      body: body,
      name: "ChiaBill"
    });

    return jsonResponse({ ok: true });
  } catch (error) {
    console.error("ChiaBill mail webhook error:", error);
    return jsonResponse({
      ok: false,
      error: String(error && error.message ? error.message : error)
    });
  }
}

function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
