const { Translate } = require("@google-cloud/translate").v2;

function getClient() {
  const creds = JSON.parse(process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON);
  return new Translate({ credentials: creds });
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin",  "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();

  try {
    const { text, direction } = req.body;
    const isIgboToEng = direction !== "english-to-igbo";
    const client = getClient();
    const [translation] = await client.translate(text, {
      from: isIgboToEng ? "ig" : "en",
      to:   isIgboToEng ? "en" : "ig",
    });
    res.status(200).json({ translation, source: text });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
