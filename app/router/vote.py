from fastapi import Depends, FastAPI, Response,status,APIRouter,HTTPException
from sqlmodel import select
from .. import database, models, utils, oauth2

router=APIRouter(
    prefix="/vote",
    tags=['vote']
)

@router.post("/", status_code=status.HTTP_201_CREATED)
def vote(db:database.SessionLocal, vote:models.VoteBase,current_user=Depends(oauth2.get_current_user)):
    
    #check if post exists, --> if not 404
    post = db.exec(select(models.Post).where(models.Post.id == vote.post_id)).first()

    if not post:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,detail=f"Post with id {vote.post_id} not found.")

#check if vote exists
    vote_query=db.exec(select(models.Vote).where(models.Vote.post_id == vote.post_id, models.Vote.user_id ==current_user.id))
    found_vote = vote_query.first()

#apply logic
    if vote.flag==1:
        if found_vote:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT,detail=f"User {current_user.id} has already voted on post {vote.post_id}")
        
        new_vote=models.Vote(post_id=vote.post_id, user_id=current_user.id)
        db.add(new_vote)
        db.commit()
        return {"message":"Vote added successfully"}
    
    else:
        if not found_vote:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vote does not exist.")
        db.delete(found_vote)
        db.commit()
        return {"message":"Vote removed successfully."}

