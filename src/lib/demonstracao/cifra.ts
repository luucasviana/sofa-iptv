"use client";

// Cifra a lista do cliente no formato que o banco exige: iv.selo.texto, em base64url (AES-256-GCM).
// Na demonstração a chave nasce neste navegador. Com servidor, isto vai para lá, com CHAVE_DAS_LISTAS.
import { guardar, lerMemoria } from "@/lib/demonstracao/memoria";

const SELO = 16;

const paraTexto = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");

const paraBytes = (texto: string) =>
  Uint8Array.from(atob(texto.replaceAll("-", "+").replaceAll("_", "/")), (letra) =>
    letra.charCodeAt(0),
  );

async function chave() {
  let guardada = lerMemoria().chaveDasListas;
  if (!guardada) {
    guardada = paraTexto(crypto.getRandomValues(new Uint8Array(32)));
    guardar({ chaveDasListas: guardada });
  }
  return crypto.subtle.importKey("raw", paraBytes(guardada), "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
}

export async function cifrar(texto: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cifrado = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      await chave(),
      new TextEncoder().encode(texto),
    ),
  );
  return [iv, cifrado.slice(-SELO), cifrado.slice(0, -SELO)].map(paraTexto).join(".");
}

export async function decifrar(guardado: string) {
  const [iv, selo, texto] = guardado.split(".").map(paraBytes);
  if (!iv || !selo || !texto) throw new Error("Lista fora do formato.");
  const aberto = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    await chave(),
    new Uint8Array([...texto, ...selo]),
  );
  return new TextDecoder().decode(aberto);
}
