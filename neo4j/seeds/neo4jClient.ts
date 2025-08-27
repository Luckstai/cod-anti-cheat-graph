import neo4j from 'neo4j-driver';
import * as dotenv from 'dotenv';
dotenv.config();

const uri = process.env.NEO4J_URI as string;
const user = process.env.NEO4J_USER as string;
const password = process.env.NEO4J_PASSWORD as string;

export const driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
