import superjson from "superjson";
import { scorecardStore } from "../../helpers/scorecardStore";
import { schema, type OutputType } from "./get_GET.schema";

export async function handle(request: Request) {
  try {
    const url = new URL(request.url);
    const parsed = schema.safeParse({ id: url.searchParams.get("id") ?? "" });
    if (!parsed.success) {
      return new Response(superjson.stringify({ error: "Missing scorecard id." }), { status: 400 });
    }
    const detail = await scorecardStore.load(parsed.data.id);
    if (!detail) {
      return new Response(superjson.stringify({ error: "This scorecard no longer exists." }), { status: 404 });
    }
    return new Response(superjson.stringify(detail satisfies OutputType));
  } catch (error) {
    console.error("Could not load scorecard", error);
    return new Response(superjson.stringify({ error: "Could not load the scorecard." }), { status: 500 });
  }
}