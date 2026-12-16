/** Lo guardado es personal: solo contesta a esta computadora y a esta misma página. */
export const refuse = (request: Request) => {
  const host = (request.headers.get("host") ?? "").replace(/:\d+$/, "");
  const site = request.headers.get("sec-fetch-site");
  if (!["localhost", "127.0.0.1", "[::1]"].includes(host) || (site && site !== "same-origin" && site !== "none"))
    return Response.json({ error: "No permitido" }, { status: 403 });
};
