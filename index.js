const express = require("express");
const { createClient } = require("@supabase/supabase-js");
const ws = require("ws");
require("dotenv").config();

const port = process.env.PORT || 3000;

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    realtime: {
      transport: ws,
    },
  },
);

const app = express();
app.use(express.json());

app.get("/", (req, res) => {
  res.status(200).json({ message: "API running" });
});

app.post("/register", async (req, res) => {
  try {
    const { email, password } = req.body;
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });
    if (error) {
      return res.status(400).json({ error: error.message });
    }
    res.status(200).json({ data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      return res.status(500).json({ error: "Credencias invalidas!" });
    }

    return res.json(data);
  } catch (error) {
    return res.status(500).json({ error: "Erro ao executar" });
  }
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
