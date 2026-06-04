const { Translate } = require("@google-cloud/translate").v2;
const textToSpeech  = require("@google-cloud/text-to-speech");
const speech        = require("@google-cloud/speech");

function getClients() {
  const raw = process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON;
  if (!raw) throw new Error("GOOGLE_APPLICATION_CREDENTIALS_JSON not set");
  const fixed = raw.replace(/\\\\n/g, "\\n");
  const creds = JSON.parse(fixed);
  const opts = { credentials: creds };
  return {
    translate: new Translate(opts),
    tts:       new textToSpeech.TextToSpeechClient(opts),
    stt:       new speech.SpeechClient(opts),
  };
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin",  "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const { audio, direction } = req.body;
    if (!audio) return res.status(400).json({ error: "No audio provided" });

    const { translate, tts, stt } = getClients();
    const isIgboToEng = direction !== "english-to-igbo";

    const [sttResponse] = await stt.recognize({
      audio:  { content: audio },
      config: {
        encoding:                   "WEBM_OPUS",
        sampleRateHertz:            48000,
        languageCode:               isIgboToEng ? "ig-NG" : "en-US",
        enableAutomaticPunctuation: true,
        model:                      "default",
      },
    });

    const transcript = sttResponse.results
      .map(r => r.alternatives[0]?.transcript || "")
      .join(" ")
      .trim();

    if (!transcript) {
      return res.status(200).json({ transcript: "", translation: "", audio: null });
    }

    const [translation] = await translate.translate(transcript, {
      from: isIgboToEng ? "ig" : "en",
      to:   isIgboToEng ? "en" : "ig",
    });

    const [ttsResponse] = await tts.synthesizeSpeech({
      input: { text: translation },
      voice: {
        languageCode: "en-US",
        name: isIgboToEng ? "en-US-Wavenet-D" : "en-US-Wavenet-F",
      },
      audioConfig: { audioEncoding: "MP3", speakingRate: 0.9 },
    });

    res.status(200).json({
      transcript,
      translation,
      audio: Buffer.from(ttsResponse.audioContent).toString("base64"),
    });

  } catch (err) {
    console.error("Pipeline error:", err.message);
    res.status(500).json({ error: err.message });
  }
};