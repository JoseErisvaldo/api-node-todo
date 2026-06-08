const express = require("express");
const cors = require("cors");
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
app.use(
  cors({
    origin: "http://localhost:5173",
  }),
);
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

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({ error: "Token não enviado" });
    }

    const token = authHeader.split(" ")[1];

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(token);

    if (error || !user) {
      return res.status(401).json({ error: "Token inválido" });
    }

    req.user = user;
    next();
  } catch {
    return res.status(500).json({ error: "Erro ao autenticar" });
  }
};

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

app.post("/todo", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { title, description, is_completed } = req.body;

    const { data, error } = await supabase
      .from("todo")
      .insert([
        {
          title: title,
          description: description,
          is_completed: is_completed,
          user_id: userId,
        },
      ])
      .select("*");
    if (error) {
      return res.status(500).json({ error: "Error ao inserir dados!" });
    }

    return res.status(201).json({ message: data });
  } catch (error) {}
});

app.get("/todo", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { data, error } = await supabase
      .from("todo")
      .select("*")
      .eq("user_id", userId);

    if (error) {
      return res.status(500).json({ error: "Erro ao buscar dados!" });
    }

    return res.status(200).json({ message: data });
  } catch (error) {
    return res.status(500).json({ error: "Erro ao buscar dados!" });
  }
});

app.get("/todo/:id", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const { data, error } = await supabase
      .from("todo")
      .select("*")
      .eq("id", id)
      .eq("user_id", userId)
      .single();

    if (error) {
      return res.status(500).json({ error: "Erro ao buscar o id ", id });
    }
    return res.status(200).json({ message: data });
  } catch (error) {
    return res.status(500).json({ error: "Erro ao buscar o id" });
  }
});

app.put("/todo/:id", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { title, description, is_completed } = req.body;

    const { data, error } = await supabase
      .from("todo")
      .update({
        title,
        description,
        is_completed,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("user_id", userId)
      .select("*");

    if (error) {
      return res.status(500).json({ error: "Erro ao atualizar", id });
    }
    return res.json({ todo: data });
  } catch (error) {
    return res.status(500).json({ error: "Erro ao atualizar" });
  }
});

app.delete("/todo/:id", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const { error } = await supabase
      .from("todo")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      return res.status(500).json({ error: "Erro ao deletar" });
    }

    return res.json({ message: "Tarefa deletada" });
  } catch (error) {
    return res.status(500).json({ error: "Erro ao deletar" });
  }
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
