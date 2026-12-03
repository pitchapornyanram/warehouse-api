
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
        integer reorder_point "check < 100"
        boolean is_active
    }

    warehouses {
        bigint id PK
        varchar(50) code UK
        varchar(200) name
        boolean is_active 
    }
    
    stock_balances {
        bigint id PK
        bigint product_id FK,UK
        bigint warehouse_id FK,UK
        integer quantity "check >= 0"
        %% Index: idx_balances_warehouse (warehouse_id)
    }

    stock_documents {
        bigint id PK
        varchar(50) doc_no UK
        varchar(50) type "check: receive, issue, transfer, adjust, reversal"
        bigint created_by FK
        timestamptz created_at 
        bigint reverses_id FK,UK
    }

    stock_movements {
        bigint id PK
        bigint document_id FK
        bigint product_id FK
        bigint warehouse_id FK
        integer quantity_change "check <> 0"
        timestamptz created_at
        %% Index: idx_movements_document (document_id)
    }


    products ||--o{ stock_balances : has_balance_in
    warehouses ||--o{ stock_balances : stores

    users ||--o{ stock_documents : performs
    stock_documents |o--o| stock_documents : reverses

    stock_documents ||--|{ stock_movements : contains
    products ||--o{ stock_movements : moved_in
    warehouses ||--o{ stock_movements : records




```