import { Router, Request, Response, NextFunction } from "express";
import * as TarefaModel from "../models/tarefaModel";

export const tarefaRoutes = Router();

function consumirFlash(req: Request): string | null {
  const mensagem = req.session.flash ?? null;
  req.session.flash = null;
  return mensagem;
}

function exigirLogin(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    req.session.flash = "Faça login para acessar suas tarefas.";
    return res.redirect("/login");
  }
  next();
}

tarefaRoutes.get("/tarefas", exigirLogin, async (req: Request, res: Response) => {
  const tarefas = await TarefaModel.listarPorUsuario(req.session.userId!);
  res.render("tarefas", {
    nome: req.session.userName,
    tarefas,
    flash: consumirFlash(req),
  });
});

tarefaRoutes.post("/tarefas", exigirLogin, async (req: Request, res: Response) => {
  const texto = String(req.body.texto ?? "").trim();

  if (!texto) {
    req.session.flash = "Digite uma tarefa válida.";
    return res.redirect("/tarefas");
  }

  await TarefaModel.adicionar(req.session.userId!, texto);
  req.session.flash = "Tarefa adicionada!";
  res.redirect("/tarefas");
});

tarefaRoutes.post("/tarefas/:id/concluir", exigirLogin, async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  await TarefaModel.concluir(id, req.session.userId!);
  res.redirect("/tarefas");
});

tarefaRoutes.post("/tarefas/:id/remover", exigirLogin, async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  await TarefaModel.remover(id, req.session.userId!);
  req.session.flash = "Tarefa removida!";
  res.redirect("/tarefas");
});

// Bônus: apenas admins conseguem ver todas as tarefas.
tarefaRoutes.get("/admin/tarefas", exigirLogin, async (req: Request, res: Response) => {
  if (req.session.role !== "admin") {
    req.session.flash = "Acesso negado: apenas admin.";
    return res.redirect("/tarefas");
  }

  const tarefas = await TarefaModel.listarTodas();
  res.json(tarefas);
});
