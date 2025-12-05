"""Cart router."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from decimal import Decimal
from app.database import get_db
from app.models.order import Cart, CartItem
from app.models.product import Product
from app.models.user import User
from app.schemas.order import CartItemCreate, CartResponse
from app.auth import get_current_user

router = APIRouter(prefix="/api/cart", tags=["Cart"])


def get_or_create_cart(user: User, db: Session) -> Cart:
    """Get user's cart or create one if it doesn't exist."""
    cart = db.query(Cart).filter(Cart.user_id == user.id).first()
    if not cart:
        cart = Cart(user_id=user.id)
        db.add(cart)
        db.commit()
        db.refresh(cart)
    return cart


def calculate_cart_total(cart: Cart) -> tuple[int, Decimal]:
    """Calculate total items and amount in cart."""
    total_items = sum(item.quantity for item in cart.items)
    total_amount = sum(
        Decimal(str(item.quantity)) * item.product.price
        for item in cart.items
    )
    return total_items, total_amount


@router.get("", response_model=CartResponse)
def get_cart(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get current user's cart."""
    cart = db.query(Cart).options(
        joinedload(Cart.items).joinedload(CartItem.product)
    ).filter(Cart.user_id == current_user.id).first()
    
    if not cart:
        cart = get_or_create_cart(current_user, db)
        total_items, total_amount = 0, Decimal("0.00")
    else:
        total_items, total_amount = calculate_cart_total(cart)
    
    return CartResponse(
        id=cart.id,
        items=cart.items,
        total_items=total_items,
        total_amount=total_amount
    )


@router.post("/items", response_model=CartResponse, status_code=status.HTTP_201_CREATED)
def add_to_cart(
    item_data: CartItemCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Add an item to the cart."""
    # Verify product exists and is active
    product = db.query(Product).filter(
        Product.id == item_data.product_id,
        Product.is_active == True
    ).first()
    
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found"
        )
    
    # Check stock
    if product.stock_quantity < item_data.quantity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Insufficient stock"
        )
    
    # Get or create cart
    cart = get_or_create_cart(current_user, db)
    
    # Check if product already in cart
    cart_item = db.query(CartItem).filter(
        CartItem.cart_id == cart.id,
        CartItem.product_id == item_data.product_id
    ).first()
    
    if cart_item:
        # Update quantity
        new_quantity = cart_item.quantity + item_data.quantity
        if product.stock_quantity < new_quantity:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Insufficient stock"
            )
        cart_item.quantity = new_quantity
    else:
        # Add new item
        cart_item = CartItem(
            cart_id=cart.id,
            product_id=item_data.product_id,
            quantity=item_data.quantity
        )
        db.add(cart_item)
    
    db.commit()
    
    # Refresh cart with items
    db.refresh(cart)
    cart = db.query(Cart).options(
        joinedload(Cart.items).joinedload(CartItem.product)
    ).filter(Cart.id == cart.id).first()
    
    total_items, total_amount = calculate_cart_total(cart)
    
    return CartResponse(
        id=cart.id,
        items=cart.items,
        total_items=total_items,
        total_amount=total_amount
    )


@router.put("/items/{product_id}", response_model=CartResponse)
def update_cart_item(
    product_id: int,
    item_data: CartItemCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update quantity of an item in the cart."""
    cart = get_or_create_cart(current_user, db)
    
    cart_item = db.query(CartItem).filter(
        CartItem.cart_id == cart.id,
        CartItem.product_id == product_id
    ).first()
    
    if not cart_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Item not in cart"
        )
    
    # Check stock
    product = db.query(Product).filter(Product.id == product_id).first()
    if product.stock_quantity < item_data.quantity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Insufficient stock"
        )
    
    if item_data.quantity <= 0:
        # Remove item if quantity is 0 or negative
        db.delete(cart_item)
    else:
        cart_item.quantity = item_data.quantity
    
    db.commit()
    
    # Refresh cart
    cart = db.query(Cart).options(
        joinedload(Cart.items).joinedload(CartItem.product)
    ).filter(Cart.id == cart.id).first()
    
    total_items, total_amount = calculate_cart_total(cart)
    
    return CartResponse(
        id=cart.id,
        items=cart.items,
        total_items=total_items,
        total_amount=total_amount
    )


@router.delete("/items/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_from_cart(
    product_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Remove an item from the cart."""
    cart = db.query(Cart).filter(Cart.user_id == current_user.id).first()
    
    if not cart:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Cart not found"
        )
    
    cart_item = db.query(CartItem).filter(
        CartItem.cart_id == cart.id,
        CartItem.product_id == product_id
    ).first()
    
    if not cart_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Item not in cart"
        )
    
    db.delete(cart_item)
    db.commit()


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
def clear_cart(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Clear all items from the cart."""
    cart = db.query(Cart).filter(Cart.user_id == current_user.id).first()
    
    if cart:
        db.query(CartItem).filter(CartItem.cart_id == cart.id).delete()
        db.commit()

