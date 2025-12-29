from sqlmodel import TIMESTAMP, Column, ForeignKey, Integer, Relationship, SQLModel,Field, String,text
from pydantic import EmailStr
from datetime import datetime

# Shared fields between user-related models
class UserBase(SQLModel):
    email: EmailStr = Field(sa_column=Column(String, unique=True))
    password: str 

# This is the actual database table
class User(UserBase, table = True):
    __tablename__= "user"
    id: int | None = Field(default=None, primary_key=True)
    created_at : datetime | None = Field(default_factory = datetime.utcnow, sa_column=Column(TIMESTAMP(timezone=True),nullable=False, server_default=text("now()")))

# Used for: signup request
# Contains: email + password
class UserCreate(UserBase):
    pass

# Used for: sending user data back to the client
class UserResponse(SQLModel):
    id : int
    email: EmailStr
    created_at : datetime

# Used for: login request
class UserLogin(UserBase):
    pass

# Common fields for posts.
class PostBase(SQLModel):
    title: str
    content: str
    published: bool | None = Field(default=True)

class Post(PostBase, table = True):
    __tablename__= "post"
    id : int | None = Field(default=None, primary_key=True)
    created_at : datetime | None = Field(default_factory=datetime.utcnow, sa_column=Column(TIMESTAMP(timezone=True), nullable=False))
    owner_id : int = Field(sa_column=Column(Integer, ForeignKey("user.id", ondelete="CASCADE"), nullable=False))
    owner: User = Relationship()


# Used for: creating new posts
class CreatePost(PostBase):
    pass

# Used for: PUT update
# All fields required.
class UpdatePost(PostBase):
    pass


# Used for: PATCH update
# All fields optional.
class PatchPost(SQLModel):
    title : str | None = None
    content : str | None = None
    published : bool | None = None


# Used for: returning post data
# Includes owner info without password.
class PostResponse(PostBase):
    id: int
    created_at: datetime
    owner: UserResponse


class PostOut(SQLModel):
    Post: PostResponse
    votes: int

# Used for: login response
class Token(SQLModel):
    access_token : str
    token_type: str

# Used for: decoded JWT token payload (user_id).
class TokenData(SQLModel):
    id : int

class VoteBase(SQLModel):
    post_id:int | None=Field(default=None)
    flag : int=Field(le=1)

class Vote(SQLModel, table=True):
    __tablename__="vote"
    user_id:int=Field(sa_column=Column(Integer,ForeignKey("user.id", ondelete="CASCADE"),primary_key=True))
    post_id:int=Field(sa_column=Column(Integer,ForeignKey("post.id", ondelete="CASCADE"),primary_key=True))
