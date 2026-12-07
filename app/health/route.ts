// Keep the container health check independent of the upstream demo service.
export function GET() {
  return new Response("OK");
}
