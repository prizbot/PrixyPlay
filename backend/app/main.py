import socketio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.database import Base, engine
from app.auth.routes import router as auth_router
from app.users.routes import router as users_router
from app.rooms.routes import router as rooms_router
from app.websocket.sio_server import sio
from app.websocket import handlers  # noqa: F401 registers socket event handlers

Base.metadata.create_all(bind=engine)

print("=" * 80)
print("PrixyPlay Startup")
print("CORS RAW:", repr(settings.cors_origins_raw))
print("CORS LIST:", settings.cors_origins)
print("=" * 80)

fastapi_app = FastAPI(title="PrixyPlay")

fastapi_app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

fastapi_app.include_router(auth_router)
fastapi_app.include_router(users_router)
fastapi_app.include_router(rooms_router)


@fastapi_app.get("/api/health")
def health_check():
    return {"status": "ok"}


app = socketio.ASGIApp(
    sio,
    other_asgi_app=fastapi_app,
    socketio_path="socket.io",
)