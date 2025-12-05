"""Seed database with sample data."""
from sqlalchemy.orm import Session
from app.database import SessionLocal, init_db
from app.models.user import User
from app.models.product import Product, Category
from app.auth import get_password_hash


def seed_database():
    """Populate database with sample data."""
    db = SessionLocal()
    
    try:
        # Check if data already exists
        if db.query(User).first():
            print("Database already seeded")
            return
        
        print("Seeding database...")
        
        # Create admin user
        admin = User(
            email="admin@ecommerce.com",
            full_name="Admin User",
            hashed_password=get_password_hash("admin123"),
            is_admin=True
        )
        db.add(admin)
        
        # Create test user
        user = User(
            email="user@example.com",
            full_name="Test User",
            hashed_password=get_password_hash("user123"),
            is_admin=False
        )
        db.add(user)
        
        # Create categories
        categories_data = [
            {"name": "Electronics", "description": "Electronic devices and gadgets", "image_url": "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=400"},
            {"name": "Clothing", "description": "Fashion and apparel", "image_url": "https://images.unsplash.com/photo-1445205170230-053b83016050?w=400"},
            {"name": "Books", "description": "Books and educational materials", "image_url": "https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400"},
            {"name": "Home & Garden", "description": "Home decor and garden supplies", "image_url": "https://images.unsplash.com/photo-1484154218962-a197022b5858?w=400"},
            {"name": "Sports", "description": "Sports equipment and fitness gear", "image_url": "https://images.unsplash.com/photo-1461896836934- voices-sports-basketball?w=400"},
        ]
        
        categories = []
        for cat_data in categories_data:
            category = Category(**cat_data)
            db.add(category)
            categories.append(category)
        
        db.flush()  # Get category IDs
        
        # Create products
        products_data = [
            # Electronics
            {"name": "Wireless Headphones", "description": "High-quality wireless headphones with noise cancellation", "price": 149.99, "stock_quantity": 50, "category_id": categories[0].id, "image_url": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400"},
            {"name": "Smart Watch", "description": "Feature-rich smartwatch with health tracking", "price": 299.99, "stock_quantity": 30, "category_id": categories[0].id, "image_url": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400"},
            {"name": "Laptop Stand", "description": "Ergonomic aluminum laptop stand", "price": 49.99, "stock_quantity": 100, "category_id": categories[0].id, "image_url": "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=400"},
            {"name": "USB-C Hub", "description": "7-in-1 USB-C hub with HDMI and SD card reader", "price": 59.99, "stock_quantity": 75, "category_id": categories[0].id, "image_url": "https://images.unsplash.com/photo-1625723044792-44de16ccb4e8?w=400"},
            
            # Clothing
            {"name": "Classic T-Shirt", "description": "Comfortable cotton t-shirt in various colors", "price": 24.99, "stock_quantity": 200, "category_id": categories[1].id, "image_url": "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400"},
            {"name": "Denim Jeans", "description": "Classic fit denim jeans", "price": 79.99, "stock_quantity": 80, "category_id": categories[1].id, "image_url": "https://images.unsplash.com/photo-1542272604-787c3835535d?w=400"},
            {"name": "Running Shoes", "description": "Lightweight running shoes with cushioning", "price": 129.99, "stock_quantity": 60, "category_id": categories[1].id, "image_url": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400"},
            
            # Books
            {"name": "Kubernetes in Action", "description": "Comprehensive guide to Kubernetes", "price": 49.99, "stock_quantity": 40, "category_id": categories[2].id, "image_url": "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400"},
            {"name": "Python Crash Course", "description": "Hands-on introduction to Python programming", "price": 39.99, "stock_quantity": 55, "category_id": categories[2].id, "image_url": "https://images.unsplash.com/photo-1532012197267-da84d127e765?w=400"},
            {"name": "Clean Code", "description": "A handbook of agile software craftsmanship", "price": 44.99, "stock_quantity": 35, "category_id": categories[2].id, "image_url": "https://images.unsplash.com/photo-1589998059171-988d887df646?w=400"},
            
            # Home & Garden
            {"name": "Indoor Plant Pot", "description": "Modern ceramic plant pot with drainage", "price": 29.99, "stock_quantity": 90, "category_id": categories[3].id, "image_url": "https://images.unsplash.com/photo-1485955900006-10f4d324d411?w=400"},
            {"name": "LED Desk Lamp", "description": "Adjustable LED desk lamp with USB charging", "price": 44.99, "stock_quantity": 65, "category_id": categories[3].id, "image_url": "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=400"},
            
            # Sports
            {"name": "Yoga Mat", "description": "Non-slip yoga mat with carrying strap", "price": 34.99, "stock_quantity": 120, "category_id": categories[4].id, "image_url": "https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=400"},
            {"name": "Resistance Bands Set", "description": "Set of 5 resistance bands with different strengths", "price": 24.99, "stock_quantity": 150, "category_id": categories[4].id, "image_url": "https://images.unsplash.com/photo-1598289431512-b97b0917affc?w=400"},
            {"name": "Water Bottle", "description": "Insulated stainless steel water bottle", "price": 29.99, "stock_quantity": 200, "category_id": categories[4].id, "image_url": "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=400"},
        ]
        
        for prod_data in products_data:
            product = Product(**prod_data)
            db.add(product)
        
        db.commit()
        print("Database seeded successfully!")
        print("\nTest accounts:")
        print("  Admin: admin@ecommerce.com / admin123")
        print("  User:  user@example.com / user123")
        
    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    init_db()
    seed_database()

