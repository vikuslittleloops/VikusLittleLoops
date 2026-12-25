import logging

from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import DataError, IntegrityError

from app.api.routes import admin, auth, catalog, customer, homepage, misc, orders, products, uploads
from app.core.config import settings

app = FastAPI(
    title=settings.PROJECT_NAME,
    version="0.1.0",
    description="Backend API for Viku's Little Loops — handmade luxury crochet boutique.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

log = logging.getLogger(__name__)


# When the database refuses something, tell the person why: the shop's forms and
# the admin panel show "detail". Without this they only saw "server error".
@app.exception_handler(DataError)
def too_long(request, exc):
    log.warning("%s %s: %s", request.method, request.url.path, exc.orig)
    return JSONResponse({"detail": "One of the texts or numbers is too long. Please shorten it and try again."}, status_code=422)


@app.exception_handler(IntegrityError)
def clash(request, exc):
    log.warning("%s %s: %s", request.method, request.url.path, exc.orig)
    return JSONResponse({"detail": "This clashes with something that is already saved. Reload the page and try again."}, status_code=409)


api = APIRouter(prefix=settings.API_PREFIX)
api.include_router(auth.router)
api.include_router(customer.router)
api.include_router(products.router)
api.include_router(catalog.router)
api.include_router(misc.router)
api.include_router(orders.router)
api.include_router(homepage.router)
api.include_router(uploads.router)
api.include_router(admin.router)
app.include_router(api)


@app.get("/", tags=["health"])
def root():
    return {"name": settings.PROJECT_NAME, "status": "ok", "docs": "/docs"}


@app.get(f"{settings.API_PREFIX}/health", tags=["health"])
def health():
    return {"status": "healthy"}
