import { Router, Request, Response } from "express";
import * as UserModel from "../models/userModel";

export const authRoutes = Router();

function consumirFlash(req: Request): string | null {
  const mensagem = req.session.flash ?? null;
  req.session.flash = null;
  return mensagem;
}

function emailValido(email: string): boolean {
  return email.includes("@") && email.includes(".");
}

authRoutes.get("/", (req: Request, res: Response) => {
  if (req.session.userId) return res.redirect("/tarefas");
  return res.redirect("/login");
});

authRoutes.get("/login", (req: Request, res: Response) => {
  res.render("login", { flash: consumirFlash(req) });
});

authRoutes.get("/registro", (req: Request, res: Response) => {
  res.render("registro", { flash: consumirFlash(req) });
});

authRoutes.post("/registro", async (req: Request, res: Response) => {
  const { nome, email, senha } = req.body;

  if (!nome || !email || !senha || senha.length < 6) {
    req.session.flash = "Preencha todos os campos. A senha precisa ter pelo menos 6 caracteres.";
    return res.redirect("/registro");
  }

  if (!emailValido(email)) {
    req.session.flash = "Email inválido!";
    return res.redirect("/registro");
  }

  try {
    await UserModel.registrar(nome, email, senha);
    req.session.flash = "Conta criada! Faça login.";
    return res.redirect("/login");
  } catch (error) {
    req.session.flash = "Este email já está cadastrado.";
    return res.redirect("/registro");
  }
});

authRoutes.post("/login", async (req: Request, res: Response) => {
  const { email, senha } = req.body;

  const user = await UserModel.login(email ?? "", senha ?? "");
  if (!user) {
    req.session.flash = "Email ou senha incorretos";
    return res.redirect("/login");
  }

  req.session.userId = user.id;
  req.session.userName = user.nome;
  req.session.role = user.role ?? "user";
  req.session.flash = "Bem-vindo!";
  return res.redirect("/tarefas");
});

authRoutes.get("/logout", (req: Request, res: Response) => {
  req.session.destroy(() => {
    res.redirect("/login");
  });
});
