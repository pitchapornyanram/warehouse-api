# ER Diagram - Multi-Warehouse Inventory Management System

```mermaid
erDiagram

    users {
        bigint id PK
        varchar(200) name
        varchar(200) email UK
        varchar(20) role "check: admin, staff"
    }

    products {
        bigint id PK
        varchar(50) sku UK
        varchar(200) name
        varchar(50) unit
        bigint reorder_point "default 0, check >= 0"
        boolean is_active "default true"
    }

    warehouses {
        bigint id PK
        varchar(50) code UK
        varchar(200) name
        boolean is_active "default true"
    }

    stock_balances {
        bigint id PK
        bigint product_id FK,UK "UK: (product_id, warehouse_id)"
        bigint warehouse_id FK,UK "UK: (product_id, warehouse_id); idx_balances_warehouse"
        bigint quantity "default 0, check >= 0"
    }

    stock_documents {
        bigint id PK
        varchar(50) doc_no UK
        varchar(50) type "check: receive, issue, transfer, adjust, reversal"
        bigint created_by FK
        timestamptz created_at
        bigint reverses_id FK,UK "nullable"
    }

    stock_movements {
        bigint id PK
        bigint document_id FK "idx_movements_document"
        bigint product_id FK "idx_movements_product_created (product_id, created_at)"
        bigint warehouse_id FK "idx_movements_warehouse_created (warehouse_id, created_at)"
        bigint quantity_change "check <> 0"
        timestamptz created_at "in idx_movements_product_created and idx_movements_warehouse_created"
    }

    %% All FKs: ON UPDATE CASCADE, ON DELETE RESTRICT
    %% App rule (not enforced by DB): each stock_document must have >= 1 stock_movement
    products ||--o{ stock_balances : "has_balance_in"
    warehouses ||--o{ stock_balances : "stores"

    users ||--o{ stock_documents : "performs"
    stock_documents |o--o| stock_documents : "reverses"

    stock_documents ||--o{ stock_movements : "contains"
    products ||--o{ stock_movements : "moved_in"
    warehouses ||--o{ stock_movements : "records"
```