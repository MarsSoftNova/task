"""Batched POST /transpose: up to four strings per window, or everyone goes after five seconds."""

import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

BATCH_SIZE = 4
BATCH_WINDOW_SECONDS = 5.0


class TransposeRequest(BaseModel):
    text: str = Field(..., description="Input string for this request slot in the batch.")


class TransposeResponse(BaseModel):
    result: str = Field(..., description="Transpose slice for this request's position in the batch.")


class TransposeBatcher:
    """Collects concurrent /transpose calls and answers them together once the batch is ready."""

    def __init__(self) -> None:
        self._lock = asyncio.Lock()
        self._waiters: list[tuple[str, asyncio.Future[str]]] = []
        self._window_task: asyncio.Task[None] | None = None

    def _forget_timer(self) -> None:
        if self._window_task is not None and not self._window_task.done():
            self._window_task.cancel()
        self._window_task = None

    def _answer_waiters(self, waiters: list[tuple[str, asyncio.Future[str]]]) -> None:
        texts = [text for text, _ in waiters]
        for position, (_, answer) in enumerate(waiters):
            if answer.done():
                continue
            letters: list[str] = []
            for line in texts:
                if position < len(line):
                    letters.append(line[position])
            answer.set_result("".join(letters))

    async def _close_window_when_time_is_up(self) -> None:
        try:
            await asyncio.sleep(BATCH_WINDOW_SECONDS)
        except asyncio.CancelledError:
            return

        async with self._lock:
            self._window_task = None
            if not self._waiters:
                return
            batch = self._waiters
            self._waiters = []
            self._answer_waiters(batch)

    async def submit(self, text: str) -> str:
        loop = asyncio.get_running_loop()
        answer = loop.create_future()

        async with self._lock:
            self._waiters.append((text, answer))

            if len(self._waiters) == 1:
                self._window_task = asyncio.create_task(self._close_window_when_time_is_up())

            if len(self._waiters) >= BATCH_SIZE:
                self._forget_timer()
                batch = self._waiters
                self._waiters = []
                self._answer_waiters(batch)

        return await answer

    async def shutdown(self) -> None:
        async with self._lock:
            self._forget_timer()
            stuck = self._waiters
            self._waiters.clear()
            for _, answer in stuck:
                if not answer.done():
                    answer.set_exception(RuntimeError("Server stopped before this batch finished."))


batcher = TransposeBatcher()


@asynccontextmanager
async def lifespan(_: FastAPI):
    yield
    await batcher.shutdown()


app = FastAPI(title="Transpose batch API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.post("/transpose", response_model=TransposeResponse)
async def transpose(body: TransposeRequest) -> TransposeResponse:
    result = await batcher.submit(body.text)
    return TransposeResponse(result=result)
