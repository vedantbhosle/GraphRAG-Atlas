from fastapi import APIRouter, Depends, Request
from agents.schemas import ChatRequest

router = APIRouter(prefix="/api", tags=["chat"])


def _get_services(request: Request):
    return (
        request.app.state.neo4j_service,
        request.app.state.rag_service,
        request.app.state.deep_agent,
        request.app.state.codebase_store,
    )


@router.post("/chat")
def chat_with_graph(payload: ChatRequest, services=Depends(_get_services)):
    neo4j_service, rag_service, deep_agent, codebase_store = services
    graph = neo4j_service.fetch_graph()

    # Classify the query
    query_type = deep_agent.classify_query(payload.question)

    if query_type == "general":
        return rag_service.answer(payload.question, graph, payload.session_id or "default")

    # Code update flow via deep agent
    if not codebase_store.is_loaded:
        return {
            "type": "general",
            "answer": "No codebase loaded yet. Please upload a project zip or GitHub repo first before requesting code changes.",
            "highlight_node_keys": [],
            "evidence": [],
        }

    result = deep_agent.run(payload.question, graph, codebase_store, neo4j_service)
    return result
