from passlib.context import CryptContext

# This code is used to:
# ✔ Hash a password before storing it in the database
# ✔ Verify a password during login


# Creates a password hashing context called pwd_context,
# Use bcrypt hashing,
# Old or unsafe hashing methods will be marked as deprecated, not used.


pwd_context = CryptContext(schemes=["bcrypt"], deprecated=["auto"])
# Now pwd_context is ready to hash and verify passwords.

# Take a plain password like "mypassword",
# Convert it into a secure hashed string
def hash(password):
    return pwd_context.hash(password)


# Check if:
# plain_pw → password user typed during login
# hashed_pw → password stored in the database
# match each other.
# Returns True if they match
# Returns False if they don’t

def verify(plain_pw, hashed_pw):
   return pwd_context.verify(plain_pw, hashed_pw)