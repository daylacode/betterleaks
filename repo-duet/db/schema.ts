import {sqliteTable,integer,text,uniqueIndex} from "drizzle-orm/sqlite-core";
export const ideas=sqliteTable("ideas",{
 id:integer("id").primaryKey({autoIncrement:true}),sha:text("sha").notNull(),topic:text("topic").notNull(),proposal:text("proposal").notNull(),turns:text("turns"),review:text("review"),created:text("created").notNull()
},t=>[uniqueIndex("once_per_commit").on(t.sha,t.topic)]);

