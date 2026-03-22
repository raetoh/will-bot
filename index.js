const express = require("express");
const bodyParser = require("body-parser");
const axios = require("axios");
const { GoogleAuth } = require("google-auth-library");
const auth = new GoogleAuth({
const auth = new GoogleAuth({
  credentials: JSON.parse(process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON),
  scopes: "https://www.googleapis.com/auth/cloud-platform",
});
});


const app = express();
app.use(bodyParser.json());

// 🔴 REPLACE THESE
const TELEGRAM_TOKEN = "8654319712:AAF4SROZOYXI-e5xUhV5Ifwsj4cJBZCHqbM";
const PROJECT_ID = "will-drafting-chatbot";
const AGENT_ID = "c8ebfaa6-9c32-4cf0-9524-69086d511299"
const LOCATION = "global";

// 🔐 Authentication using your JSON key
const auth = new GoogleAuth({
  credentials: JSON.parse(process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON),
  scopes: "https://www.googleapis.com/auth/cloud-platform",
});

app.post("/webhook", async (req, res) => {
  try {
    const message = req.body.message?.text;
    const chatId = req.body.message?.chat?.id;

    if (!message || !chatId) {
      return res.sendStatus(200);
    }

    const client = await auth.getClient();
    const accessToken = await client.getAccessToken();

    const sessionId = String(chatId);

    const url = `https://dialogflow.googleapis.com/v3/projects/${PROJECT_ID}/locations/${LOCATION}/agents/${AGENT_ID}/sessions/${sessionId}:detectIntent`;

    const dfResponse = await axios.post(
      url,
      {
        queryInput: {
          text: {
            text: message,
          },
          languageCode: "en",
        },
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken.token || accessToken}`,
          "Content-Type": "application/json",
        },
      }
    );

    const messages = dfResponse.data.queryResult.responseMessages || [];
    let reply = "Sorry, I couldn't understand that.";

    for (const m of messages) {
      if (m.text && m.text.text && m.text.text.length > 0) {
        reply = m.text.text.join("\n");
        break;
      }
    }

    await axios.post(
      `https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`,
      {
        chat_id: chatId,
        text: reply,
      }
    );

    res.sendStatus(200);
  } catch (error) {
    console.error(error.response?.data || error.message || error);
    res.sendStatus(500);
  }
});

app.get("/", (req, res) => {
  res.send("Bot is running");
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});