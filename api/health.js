module.exports = function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.status(200).json({
    status:    "ok",
    model:     "abasseyfresh/whisper-large-v3-igbo",
    timestamp: new Date().toISOString(),
  });
};