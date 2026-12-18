import {sqliteTable,text,integer} from "drizzle-orm/sqlite-core"
export const requests=sqliteTable("requests",{id:integer("id").primaryKey({autoIncrement:true}),title:text("title").notNull(),created:integer("created").notNull(),card:text("card")})
