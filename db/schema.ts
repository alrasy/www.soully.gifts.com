import { sqliteTable, text, integer, index, uniqueIndex } from 'drizzle-orm/sqlite-core';
export const products = sqliteTable('products', {
  id:text('id').primaryKey(), name:text('name').notNull(), category:text('category').notNull(),
  kind:text('kind').notNull(), subtitle:text('subtitle').notNull(), description:text('description').notNull(),
  priceFils:integer('price_fils').notNull(), cell:integer('cell').notNull(), tag:text('tag').notNull(),
  active:integer('active').notNull().default(1), demo:integer('demo').notNull().default(1), updatedAt:text('updated_at').notNull(),
});
export const settings = sqliteTable('store_settings',{key:text('key').primaryKey(),value:text('value').notNull()});
export const orders = sqliteTable('orders',{
  id:text('id').primaryKey(), reference:text('reference').notNull(), requestKey:text('request_key').notNull(),
  requestHash:text('request_hash').notNull(), userId:text('user_id'), status:text('status').notNull().default('new'),
  mode:text('mode').notNull(), paymentMethod:text('payment_method').notNull(), paymentStatus:text('payment_status').notNull().default('unpaid'),
  customerName:text('customer_name').notNull(),customerPhone:text('customer_phone').notNull(),
  recipientJson:text('recipient_json').notNull(),itemsJson:text('items_json').notNull(),
  subtotalFils:integer('subtotal_fils').notNull(),deliveryFils:integer('delivery_fils'),totalFils:integer('total_fils'),
  createdAt:text('created_at').notNull(),updatedAt:text('updated_at').notNull(),
},table=>[uniqueIndex('orders_reference_idx').on(table.reference),uniqueIndex('orders_request_key_idx').on(table.requestKey),index('orders_created_idx').on(table.createdAt),index('orders_status_idx').on(table.status)]);
export const rateLimits=sqliteTable('order_rate_limits',{key:text('key').primaryKey(),count:integer('count').notNull(),expiresAt:integer('expires_at').notNull()});
