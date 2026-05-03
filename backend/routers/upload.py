from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile
from pydantic import BaseModel
from agents.backend_extractor import extract_backend_entities
from agents.frontend_extractor import extract_frontend_entities
from agents.graph_builder import build_graph
from agents.schemas import UploadResult
from services.file_processor import read_zip_to_text_map, read_github_to_text_map

router = APIRouter(prefix="/api", tags=["upload"])


class GitHubUploadRequest(BaseModel):
    url: str


def _get_services(request: Request):
    return request.app.state.neo4j_service, request.app.state.codebase_store


@router.post("/upload", response_model=UploadResult)
async def upload_project_zip(file: UploadFile = File(...), services=Depends(_get_services)):
    neo4j_service, codebase_store = services
    if not file.filename.endswith(".zip"):
        raise HTTPException(status_code=400, detail="Upload must be a .zip file")

    file_map = await read_zip_to_text_map(file)
    codebase_store.load(file_map, github_url="")
    frontend = extract_frontend_entities(file_map)
    backend = extract_backend_entities(file_map)
    graph = build_graph(frontend, backend)

    neo4j_service.ingest_graph(
        [node.model_dump() for node in graph.nodes],
        [edge.model_dump() for edge in graph.edges],
    )

    return UploadResult(
        total_nodes=len(graph.nodes),
        total_edges=len(graph.edges),
        files_processed=len(file_map),
    )


@router.post("/upload/github", response_model=UploadResult)
async def upload_project_github(request: GitHubUploadRequest, services=Depends(_get_services)):
    neo4j_service, codebase_store = services
    try:
        file_map = await read_github_to_text_map(request.url)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

    codebase_store.load(file_map, github_url=request.url)
    frontend = extract_frontend_entities(file_map)
    backend = extract_backend_entities(file_map)
    graph = build_graph(frontend, backend)

    neo4j_service.ingest_graph(
        [node.model_dump() for node in graph.nodes],
        [edge.model_dump() for edge in graph.edges],
    )

    return UploadResult(
        total_nodes=len(graph.nodes),
        total_edges=len(graph.edges),
        files_processed=len(file_map),
    )
