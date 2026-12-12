from typing import List, Optional
from fastapi import APIRouter, Depends, Response,status, HTTPException
from sqlmodel import select,func
from sqlalchemy.dialects import postgresql

from .. import models, database, oauth2

# All routes start with /posts
# In Swagger UI, all routes appear under "post" group.

router = APIRouter(
    prefix="/posts",
    tags=['post']
)

@router.get("/", response_model=List[models.PostOut])
def get_posts(db:database.SessionLocal, current_user = Depends(oauth2.get_current_user), limit: int=10, skip:int = 0, search: Optional[str]=""):
    posts = db.exec(select(models.Post,func.count(models.Vote.post_id).label("votes")).join(models.Vote, onclause=models.Post.id == models.Vote.post_id, isouter=True).group_by(models.Post.id).where(models.Post.title.contains(search)).limit(limit).offset(skip)).all()

    return posts


@router.get("/{id}", response_model=models.PostOut)
def get_a_post(id:int, db:database.SessionLocal):
    post = db.exec(select(models.Post, func.count(models.Vote.post_id).label("votes")).join(models.Vote, onclause=models.Post.id == models.Vote.post_id, isouter=True).group_by(models.Post.id).where(models.Post.id == id)).first()

    if not post:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Post with id {id} not found")
    
    return post

@router.post("/", response_model=models.PostResponse, status_code=status.HTTP_201_CREATED)
def create_post(db:database.SessionLocal, post_data: models.CreatePost, current_user=Depends(oauth2.get_current_user)):
    post = models.Post(owner_id=current_user.id, **post_data.model_dump())

    db.add(post)
    db.commit()
    db.refresh(post)
    return post

@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_post(id: int, db:database.SessionLocal, current_user= Depends(oauth2.get_current_user)):
    post= db.get(models.Post, id)

    if not post:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Post with id {id} not found.")
    
    if post.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=f"Only owner can delete")
    
    db.delete(post)
    db.commit()
     
    return Response(status_code=status.HTTP_204_NO_CONTENT)

@router.put("/{id}",response_model=models.PostResponse)
def update_post(id:int, post_data: models.UpdatePost, db:database.SessionLocal, current_user=Depends(oauth2.get_current_user)):
    post= db.get(models.Post, id)

    if not post:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Post with id {id} not found.")
    
    if post.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=f"Only owner can update.")
    
    post_dict = post_data.model_dump()
    for key,value in post_dict.items():
        setattr(post, key, value)

    db.commit()
    db.refresh(post)

    return post

@router.patch("/{id}", response_model=models.PostResponse)
def patch_post(id:int, post_data : models.PatchPost, db:database.SessionLocal, current_user=Depends(oauth2.get_current_user)):
    post = db.get(models.Post, id)

    if not post:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Post with id {id} not found.")
    
    if post.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only owner can update.")
    
    post_dict = post_data.model_dump()
    for key, value in post_dict.items():
        setattr(post,key,value)

    db.commit()
    db.refresh(post)

    return post