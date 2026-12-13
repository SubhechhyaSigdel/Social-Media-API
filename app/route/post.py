from typing import List, Optional
from fastapi import APIRouter, Query, Response, HTTPException, status, Depends
from sqlmodel import select
from .. import database, models, oauth2


router = APIRouter(
    prefix = "/posts",
    tags=['Post']
)

@router.get("/", response_model=List[models.PostResponse])
def getPosts(db: database.SessionLocal, current_user = Depends(oauth2.get_current_user), limit: int = Query(10, ge=1, le=100), skip: int = Query(0, ge=0), search: Optional[str] = ""): # type: ignore
    statement = (
        select(models.Post)
        .where(models.Post.title.contains(search))
        .order_by(models.Post.created_at.desc())
        .limit(limit)
        .offset(skip)
    )
    posts = db.exec(statement).all()
    return posts

@router.get("/{id}", response_model=models.PostResponse)
def get_a_post(db:database.SessionLocal,id : int, current_user = Depends(oauth2.get_current_user)):
    post = db.get(models.Post, id)

    if post == None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Post with id {id} not found.")
    
    return post


@router.post("/",status_code = status.HTTP_201_CREATED, response_model= models.PostResponse)
def createPost(db: database.SessionLocal, post_data: models.PostCreate, current_user = Depends(oauth2.get_current_user)):
    
    post = models.Post(owner_id=current_user.id, **post_data.model_dump())

    db.add(post)
    db.commit()
    db.refresh(post)

    return post

@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT )
def deletePost(id: int, db: database.SessionLocal, current_user = Depends(oauth2.get_current_user)): # type: ignore
    post = db.get(models.Post,id)

    if post == None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Post with id {id} not found.")
    
    if post.owner_id != current_user.id:
        raise HTTPException(status_code = status.HTTP_403_FORBIDDEN, detail = "Only owner can delete.")
    
    db.delete(post)
    db.commit()
    
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.put("/{id}", response_model= models.PostResponse)
def updatePost(id: int, update_data: models.PostUpdate, db: database.SessionLocal, current_user = Depends(oauth2.get_current_user)): # type: ignore
    
    post = db.get(models.Post,id)

    if post == None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Post with id {id} not found.")
    
    if post.owner_id != current_user.id:
        raise HTTPException(status_code = status.HTTP_403_FORBIDDEN, detail = "Only owner can update.")

    post_dict = update_data.model_dump()
    for key,value in post_dict.items():
        setattr(post, key,value)

    db.add(post)
    db.commit()
    db.refresh(post)

    return post
