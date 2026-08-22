"""Pets router — persisted pet profiles per user with vaccinations tracking.

Stored as an embedded ``pets`` array on the user document (no extra
collection needed). Each pet:

    { id, name, species, breed, age, notes,
      created_at, updated_at,
      vaccinations: [ { id, name, date, next_due, notes } ] }
"""
import uuid
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field


def _now():
    return datetime.now(timezone.utc).isoformat()


class Vaccination(BaseModel):
    id: Optional[str] = None
    name: str = Field(..., min_length=1, max_length=120)
    date: Optional[str] = None      # ISO date string (YYYY-MM-DD)
    next_due: Optional[str] = None
    notes: Optional[str] = None


class PetBody(BaseModel):
    name: str = Field(..., min_length=1, max_length=80)
    species: Optional[str] = Field(None, max_length=60)
    breed: Optional[str] = Field(None, max_length=120)
    age: Optional[str] = Field(None, max_length=40)
    notes: Optional[str] = Field(None, max_length=2000)
    vaccinations: Optional[List[Vaccination]] = None


def _normalize_pet(pet: dict) -> dict:
    """Fill missing fields + sanitize vaccinations."""
    now = _now()
    pet.setdefault('id', str(uuid.uuid4()))
    pet.setdefault('created_at', now)
    pet['updated_at'] = now
    vs = pet.get('vaccinations') or []
    for v in vs:
        if not v.get('id'):
            v['id'] = str(uuid.uuid4())
    pet['vaccinations'] = vs
    return pet


def build_router(get_current_user, db):
    router = APIRouter()

    @router.get('/api/pets')
    async def list_pets(user=Depends(get_current_user)):
        u = await db.users.find_one({'id': user['id']}, {'_id': 0, 'pets': 1}) or {}
        pets = u.get('pets') or []
        # Newest first
        pets.sort(key=lambda p: p.get('created_at') or '', reverse=True)
        return {'pets': pets}

    @router.post('/api/pets')
    async def create_pet(body: PetBody, user=Depends(get_current_user)):
        pet = _normalize_pet(body.model_dump(exclude_none=True))
        await db.users.update_one({'id': user['id']}, {'$push': {'pets': pet}})
        return pet

    @router.put('/api/pets/{pet_id}')
    async def update_pet(pet_id: str, body: PetBody, user=Depends(get_current_user)):
        u = await db.users.find_one({'id': user['id']}, {'_id': 0, 'pets': 1}) or {}
        pets = u.get('pets') or []
        idx = next((i for i, p in enumerate(pets) if p.get('id') == pet_id), -1)
        if idx < 0:
            raise HTTPException(404, 'Pet not found')
        updated = {**pets[idx], **body.model_dump(exclude_none=True)}
        updated['id'] = pet_id
        updated = _normalize_pet(updated)
        pets[idx] = updated
        await db.users.update_one({'id': user['id']}, {'$set': {'pets': pets}})
        return updated

    @router.delete('/api/pets/{pet_id}')
    async def delete_pet(pet_id: str, user=Depends(get_current_user)):
        await db.users.update_one(
            {'id': user['id']},
            {'$pull': {'pets': {'id': pet_id}}},
        )
        return {'ok': True}

    return router
