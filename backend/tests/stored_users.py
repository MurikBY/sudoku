from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User


async def require_user(session: AsyncSession, user_id: int) -> User:
    user = await session.get(User, user_id)
    if user is None:
        raise RuntimeError(f"user not found: {user_id}")
    return user
