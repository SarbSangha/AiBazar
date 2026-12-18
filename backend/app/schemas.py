from pydantic import BaseModel


class Image(BaseModel):
    id: int
    code: str
    title: str
    description: str
    category: str
    category_slug: str
    url: str
    width: int | None
    height: int | None
    kind: str
    tags: list[str]
    price_inr: int
    model_released: bool
    created_at: str


class ImagePage(BaseModel):
    items: list[Image]
    total: int
    page: int
    page_size: int
    has_more: bool


class Category(BaseModel):
    slug: str
    name: str
    cover_url: str | None
    count: int


class Collection(BaseModel):
    slug: str
    name: str
    cover_url: str | None
    featured: bool
    count: int


class Subscribe(BaseModel):
    email: str


class Message(BaseModel):
    ok: bool
    message: str
