import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { db } from '../db/index.js';
import { transactions, appointments, users } from '../db/schema.js';
import { eq, desc, and, gte, lte, sql } from 'drizzle-orm';
import { z } from 'zod';

const server = new Server(
  {
    name: 'bizflow-mcp',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
      resources: {},
    },
  }
);

// Tool schemas
const GetTransactionsSchema = z.object({
  userId: z.string().uuid(),
  startDate: z.string().date().optional(),
  endDate: z.string().date().optional(),
  type: z.enum(['income', 'expense']).optional(),
  limit: z.number().int().positive().default(50),
});

const CreateTransactionSchema = z.object({
  userId: z.string().uuid(),
  type: z.enum(['income', 'expense']),
  category: z.string(),
  amount: z.number().positive(),
  description: z.string().optional(),
  date: z.string().date(),
});

const GetAppointmentsSchema = z.object({
  userId: z.string().uuid(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

const CreateAppointmentSchema = z.object({
  userId: z.string().uuid(),
  title: z.string().min(1).max(255),
  description: z.string().optional(),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  allDay: z.boolean().default(false),
});

const GetStatsSchema = z.object({
  userId: z.string().uuid(),
  startDate: z.string().date().optional(),
  endDate: z.string().date().optional(),
});

const SuggestCategorySchema = z.object({
  description: z.string().min(1).max(500),
  amount: z.number().positive(),
});

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'get_transactions',
        description: 'Get user transactions with optional filters',
        inputSchema: {
          type: 'object',
          properties: {
            userId: { type: 'string', format: 'uuid', description: 'User ID' },
            startDate: { type: 'string', format: 'date', description: 'Start date filter' },
            endDate: { type: 'string', format: 'date', description: 'End date filter' },
            type: { type: 'string', enum: ['income', 'expense'], description: 'Transaction type' },
            limit: { type: 'number', default: 50, description: 'Max results' },
          },
          required: ['userId'],
        },
      },
      {
        name: 'create_transaction',
        description: 'Create a new transaction',
        inputSchema: {
          type: 'object',
          properties: {
            userId: { type: 'string', format: 'uuid', description: 'User ID' },
            type: { type: 'string', enum: ['income', 'expense'], description: 'Transaction type' },
            category: { type: 'string', description: 'Transaction category' },
            amount: { type: 'number', minimum: 0.01, description: 'Amount' },
            description: { type: 'string', description: 'Description' },
            date: { type: 'string', format: 'date', description: 'Transaction date' },
          },
          required: ['userId', 'type', 'category', 'amount', 'date'],
        },
      },
      {
        name: 'get_appointments',
        description: 'Get user appointments with optional date filters',
        inputSchema: {
          type: 'object',
          properties: {
            userId: { type: 'string', format: 'uuid', description: 'User ID' },
            startDate: { type: 'string', format: 'date-time', description: 'Start date filter' },
            endDate: { type: 'string', format: 'date-time', description: 'End date filter' },
          },
          required: ['userId'],
        },
      },
      {
        name: 'create_appointment',
        description: 'Create a new appointment',
        inputSchema: {
          type: 'object',
          properties: {
            userId: { type: 'string', format: 'uuid', description: 'User ID' },
            title: { type: 'string', minLength: 1, maxLength: 255, description: 'Appointment title' },
            description: { type: 'string', description: 'Appointment description' },
            startTime: { type: 'string', format: 'date-time', description: 'Start time' },
            endTime: { type: 'string', format: 'date-time', description: 'End time' },
            allDay: { type: 'boolean', default: false, description: 'All day event' },
          },
          required: ['userId', 'title', 'startTime', 'endTime'],
        },
      },
      {
        name: 'get_stats',
        description: 'Get user financial statistics',
        inputSchema: {
          type: 'object',
          properties: {
            userId: { type: 'string', format: 'uuid', description: 'User ID' },
            startDate: { type: 'string', format: 'date', description: 'Start date' },
            endDate: { type: 'string', format: 'date', description: 'End date' },
          },
          required: ['userId'],
        },
      },
      {
        name: 'suggest_category',
        description: 'Get AI-powered category suggestion for a transaction',
        inputSchema: {
          type: 'object',
          properties: {
            description: { type: 'string', minLength: 1, maxLength: 500, description: 'Transaction description' },
            amount: { type: 'number', minimum: 0.01, description: 'Transaction amount' },
          },
          required: ['description', 'amount'],
        },
      },
    ],
  };
});

// List available resources
server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: [
      {
        uri: 'bizflow://transactions/{userId}',
        name: 'User Transactions',
        description: 'Access to user transaction data',
        mimeType: 'application/json',
      },
      {
        uri: 'bizflow://appointments/{userId}',
        name: 'User Appointments',
        description: 'Access to user appointment data',
        mimeType: 'application/json',
      },
      {
        uri: 'bizflow://stats/{userId}',
        name: 'User Financial Stats',
        description: 'Financial statistics for the user',
        mimeType: 'application/json',
      },
    ],
  };
});

// Read resource
server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;
  
  const userIdMatch = uri.match(/bizflow:\/\/(transactions|appointments|stats)\/([a-f0-9-]+)/);
  if (!userIdMatch) {
    throw new Error(`Invalid resource URI: ${uri}`);
  }
  
  const [, resourceType, userId] = userIdMatch;
  
  switch (resourceType) {
    case 'transactions': {
      const txs = await db
        .select()
        .from(transactions)
        .where(eq(transactions.userId, userId))
        .orderBy(desc(transactions.date))
        .limit(100);
      return {
        contents: [{
          uri,
          mimeType: 'application/json',
          text: JSON.stringify(txs, null, 2),
        }],
      };
    }
    case 'appointments': {
      const apts = await db
        .select()
        .from(appointments)
        .where(eq(appointments.userId, userId))
        .orderBy(appointments.startTime);
      return {
        contents: [{
          uri,
          mimeType: 'application/json',
          text: JSON.stringify(apts, null, 2),
        }],
      };
    }
    case 'stats': {
      const incomeResult = await db
        .select({ total: sql<number>`COALESCE(SUM(${transactions.amount}), 0)` })
        .from(transactions)
        .where(and(eq(transactions.userId, userId), eq(transactions.type, 'income')));
      
      const expenseResult = await db
        .select({ total: sql<number>`COALESCE(SUM(${transactions.amount}), 0)` })
        .from(transactions)
        .where(and(eq(transactions.userId, userId), eq(transactions.type, 'expense')));
      
      const totalIncome = Number(incomeResult[0]?.total || 0);
      const totalExpense = Number(expenseResult[0]?.total || 0);
      
      return {
        contents: [{
          uri,
          mimeType: 'application/json',
          text: JSON.stringify({
            totalIncome,
            totalExpense,
            balance: totalIncome - totalExpense,
          }, null, 2),
        }],
      };
    }
    default:
      throw new Error(`Unknown resource type: ${resourceType}`);
  }
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  
  try {
    switch (name) {
      case 'get_transactions': {
        const parsed = GetTransactionsSchema.parse(args);
        const conditions = [eq(transactions.userId, parsed.userId)];
        
        if (parsed.startDate) {
          conditions.push(gte(transactions.date, parsed.startDate));
        }
        if (parsed.endDate) {
          conditions.push(lte(transactions.date, parsed.endDate));
        }
        if (parsed.type) {
          conditions.push(eq(transactions.type, parsed.type));
        }
        
        const result = await db
          .select()
          .from(transactions)
          .where(and(...conditions))
          .orderBy(desc(transactions.date))
          .limit(parsed.limit);
        
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      }
      
      case 'create_transaction': {
        const parsed = CreateTransactionSchema.parse(args);
        const result = await db
          .insert(transactions)
          .values(parsed)
          .returning();
        
        return {
          content: [{ type: 'text', text: JSON.stringify(result[0], null, 2) }],
        };
      }
      
      case 'get_appointments': {
        const parsed = GetAppointmentsSchema.parse(args);
        const conditions = [eq(appointments.userId, parsed.userId)];
        
        if (parsed.startDate) {
          conditions.push(gte(appointments.startTime, parsed.startDate));
        }
        if (parsed.endDate) {
          conditions.push(lte(appointments.startTime, parsed.endDate));
        }
        
        const result = await db
          .select()
          .from(appointments)
          .where(and(...conditions))
          .orderBy(appointments.startTime);
        
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      }
      
      case 'create_appointment': {
        const parsed = CreateAppointmentSchema.parse(args);
        const result = await db
          .insert(appointments)
          .values(parsed)
          .returning();
        
        return {
          content: [{ type: 'text', text: JSON.stringify(result[0], null, 2) }],
        };
      }
      
      case 'get_stats': {
        const parsed = GetStatsSchema.parse(args);
        const conditions = [eq(transactions.userId, parsed.userId)];
        
        if (parsed.startDate) {
          conditions.push(gte(transactions.date, parsed.startDate));
        }
        if (parsed.endDate) {
          conditions.push(lte(transactions.date, parsed.endDate));
        }
        
        const incomeResult = await db
          .select({ total: sql<number>`COALESCE(SUM(${transactions.amount}), 0)` })
          .from(transactions)
          .where(and(...conditions, eq(transactions.type, 'income')));
        
        const expenseResult = await db
          .select({ total: sql<number>`COALESCE(SUM(${transactions.amount}), 0)` })
          .from(transactions)
          .where(and(...conditions, eq(transactions.type, 'expense')));
        
        const totalIncome = Number(incomeResult[0]?.total || 0);
        const totalExpense = Number(expenseResult[0]?.total || 0);
        
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({
              totalIncome,
              totalExpense,
              balance: totalIncome - totalExpense,
            }, null, 2),
          }],
        };
      }
      
      case 'suggest_category': {
        const parsed = SuggestCategorySchema.parse(args);
        
        // Simple rule-based categorization (can be replaced with AI flow)
        const incomeKeywords = ['salary', 'payroll', 'wage', 'freelance', 'contract', 'consulting', 'investment', 'dividend', 'interest'];
        const expenseKeywords = {
          housing: ['rent', 'mortgage', 'hoa', 'property tax'],
          food: ['grocery', 'restaurant', 'food', 'uber eats', 'doordash', 'meal'],
          transportation: ['gas', 'fuel', 'uber', 'lyft', 'transit', 'parking', 'car'],
          utilities: ['electric', 'water', 'gas bill', 'internet', 'phone', 'utility'],
          entertainment: ['netflix', 'spotify', 'movie', 'game', 'entertainment'],
          healthcare: ['doctor', 'pharmacy', 'medical', 'health', 'dental', 'insurance'],
          shopping: ['amazon', 'store', 'shop', 'clothing', 'electronics'],
          education: ['course', 'tuition', 'book', 'education', 'training'],
        };
        
        const desc = parsed.description.toLowerCase();
        let category = 'other_expense';
        let confidence = 0.3;
        let reasoning = 'Default category assigned';
        
        // Check income keywords
        for (const keyword of incomeKeywords) {
          if (desc.includes(keyword)) {
            category = keyword === 'salary' || keyword === 'payroll' || keyword === 'wage' ? 'salary' :
                       keyword === 'freelance' || keyword === 'contract' || keyword === 'consulting' ? 'freelance' :
                       keyword === 'investment' || keyword === 'dividend' || keyword === 'interest' ? 'investment' : 'other_income';
            confidence = 0.8;
            reasoning = `Matched income keyword: ${keyword}`;
            break;
          }
        }
        
        // Check expense keywords
        if (category === 'other_expense') {
          for (const [cat, keywords] of Object.entries(expenseKeywords)) {
            for (const keyword of keywords) {
              if (desc.includes(keyword)) {
                category = cat;
                confidence = 0.75;
                reasoning = `Matched expense keyword: ${keyword}`;
                break;
              }
            }
            if (category !== 'other_expense') break;
          }
        }
        
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({ category, confidence, reasoning }, null, 2),
          }],
        };
      }
      
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return {
      content: [{ type: 'text', text: `Error: ${message}` }],
      isError: true,
    };
  }
});

// Start the server
const transport = new StdioServerTransport();
await server.connect(transport);
console.error('BizFlow MCP server running on stdio');