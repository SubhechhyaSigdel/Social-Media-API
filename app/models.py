from pydantic import EmailStr
from sqlmodel import BOOLEAN, TIMESTAMP, Column, Relationship, SQLModel, Field,text, Integer, ForeignKey
from datetime import datetime, timezone

class UserBase(SQLModel):
    email: EmailStr = Field(unique = True)
    password : str

class User(UserBase, table = True):
    __tablename__ = "users"
    id : int | None = Field(primary_key = True, default=None)
    created_at : datetime | None = Field(default_factory=lambda: datetime.now(timezone.utc))
    
class UserCreate(UserBase):
    pass

class UserUpdate(UserBase):
    pass

class UserResponse(SQLModel):
    id: int
    email: EmailStr
    created_at : datetime

class TokenData(SQLModel):
    id: int
    
class Token(SQLModel):
    access_token : str
    token_type : str


class PostBase(SQLModel):
    title: str 
    content : str
    published: bool | None = Field(default= True, sa_column= Column(BOOLEAN, nullable= False, server_default="True"))

class Post(PostBase, table = True):
    __tablename__ = "posts"
    id : int | None = Field(primary_key = True, default=None)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc),sa_column=Column(TIMESTAMP(timezone=True), nullable=False, server_default=text("now()")))

    owner_id : int = Field(sa_column = Column(Integer, ForeignKey("users.id", ondelete="CASCADE")))

    owner: User = Relationship()

class PostCreate(PostBase):
    pass

class PostUpdate(PostBase):
    pass

class PostResponse(PostBase):
    id: int
    created_at : datetime
    owner_id: int
    owner: UserResponse
    

