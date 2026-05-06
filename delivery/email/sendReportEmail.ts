interface EmailDeliveryResult {
  attempted: boolean;
  delivered: boolean;
  reason: string;
}

function getResendConfig() {
  const provider = process.env.EMAIL_PROVIDER;
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const to = process.env.EMAIL_TO;

  if (provider !== "resend" || !apiKey || !from || !to) {
    return null;
  }

  return {
    apiKey,
    from,
    to: to.split(",").map((item) => item.trim()).filter(Boolean)
  };
}

export async function sendReportEmail(subject: string, markdown: string): Promise<EmailDeliveryResult> {
  const config = getResendConfig();

  if (!config) {
    return {
      attempted: false,
      delivered: false,
      reason: "Email env vars are not fully configured."
    };
  }

  // TODO: Support more providers if delivery needs expand beyond Resend.
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: config.from,
      to: config.to,
      subject,
      text: markdown
    })
  });

  if (!response.ok) {
    const body = await response.text();

    return {
      attempted: true,
      delivered: false,
      reason: `Resend error: ${response.status} ${body}`
    };
  }

  return {
    attempted: true,
    delivered: true,
    reason: "Report emailed successfully."
  };
}
