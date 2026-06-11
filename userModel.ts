import { readFile, writeFile } from "fs/promises";
import bcrypt from "bcrypt";

export interface User {
  id: number;
  nome: string;
  email: string;
  senha: string;
  role: "admin" | "user";
}

const ARQUIVO = "dados/usuarios.json";
const SALT_ROUNDS = 10;

export async function carregar(): Promise<User[]> {
  try {
    return JSON.parse(await readFile(ARQUIVO, "utf-8"));
  } catch {
    await writeFile(ARQUIVO, "[]");
    return [];
  }
}

export async function salvar(users: User[]): Promise<void> {
  await writeFile(ARQUIVO, JSON.stringify(users, null, 2));
}

export async function buscarPorEmail(email: string): Promise<User | undefined> {
  const users = await carregar();
  return users.find((user) => user.email.toLowerCase() === email.toLowerCase());
}

export async function buscarPorId(id: number): Promise<User | undefined> {
  const users = await carregar();
  return users.find((user) => user.id === id);
}

export async function registrar(nome: string, email: string, senhaTexto: string): Promise<User> {
  const users = await carregar();
  const emailNormalizado = email.trim().toLowerCase();

  const emailJaExiste = users.some((user) => user.email.toLowerCase() === emailNormalizado);
  if (emailJaExiste) {
    throw new Error("EMAIL_DUPLICADO");
  }

  const hash = await bcrypt.hash(senhaTexto, SALT_ROUNDS);
  const novoUser: User = {
    id: (users.at(-1)?.id ?? 0) + 1,
    nome: nome.trim(),
    email: emailNormalizado,
    senha: hash,
    role: "user",
  };

  users.push(novoUser);
  await salvar(users);
  return novoUser;
}

export async function login(email: string, senhaTexto: string): Promise<User | null> {
  const user = await buscarPorEmail(email.trim().toLowerCase());
  if (!user) return null;

  const senhaCorreta = await bcrypt.compare(senhaTexto, user.senha);
  if (!senhaCorreta) return null;

  return user;
}
