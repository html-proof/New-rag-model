import { getEmbedding } from './embedding.service.js';
import prisma from '../config/database.js';
import { queryVectorStore } from '../vectorstore/chroma.js';
import logger from '../utils/logger.js';

/**
 * Executes a hybrid retrieval (Semantic Vector Search + Lexical Full Text Search)
 * and merges the rankings using Reciprocal Rank Fusion (RRF).
 * 
 * @param {string} queryText - The user question
 * @param {string} ownerId - ID of the authenticated user (for isolation)
 * @param {number} topK - Maximum number of chunks to return
 * @returns {Promise<Array<{ id: string, content: string, metadata: { filename: string, page: number, chunk: number }, rrfScore: number }>>}
 */
export async function retrieveContext(queryText, ownerId, topK = 5) {
  try {
    logger.info(`Starting hybrid retrieval for query: "${queryText.substring(0, 50)}..."`, { ownerId, topK });

    // 1. Generate the vector embedding for the query
    const queryEmbedding = await getEmbedding(queryText);

    // 2. Fetch Semantic Search Results (Fetch topK * 2 to have a pool for fusion)
    const semanticResults = await queryVectorStore(queryEmbedding, ownerId, topK * 2);

    // 3. Fetch Lexical Search Results (FTS or case-insensitive contains)
    let lexicalResults = [];
    const isSqlite = process.env.DATABASE_URL?.startsWith('file:') || process.env.DATABASE_URL?.includes('.db') || process.env.DATABASE_URL?.startsWith('"file:');

    if (isSqlite) {
      // Direct SQLite contains search
      const prismaChunks = await prisma.chunk.findMany({
        where: {
          ownerId: ownerId,
          content: {
            contains: queryText,
          },
        },
        take: topK * 2,
        include: {
          document: {
            select: { filename: true },
          },
        },
      });

      lexicalResults = prismaChunks.map((c) => ({
        id: c.id,
        content: c.content,
        pageNumber: c.pageNumber,
        chunkIndex: c.chunkIndex,
        documentId: c.documentId,
        filename: c.document.filename,
      }));
    } else {
      try {
        // PostgreSQL Full-Text Search raw query
        lexicalResults = await prisma.$queryRaw`
          SELECT c.id, c.content, c."pageNumber" as "pageNumber", c."chunkIndex" as "chunkIndex", c."documentId" as "documentId", d.filename as filename
          FROM "Chunk" c
          JOIN "Document" d ON c."documentId" = d.id
          WHERE c."ownerId" = ${ownerId}
            AND to_tsvector('english', c.content) @@ plainto_tsquery('english', ${queryText})
          LIMIT ${topK * 2}
        `;
      } catch (ftsError) {
        logger.warn('PostgreSQL Full Text Search failed or not supported. Falling back to contains search.', { 
          error: ftsError.message 
        });

        // Fallback: Prisma case-insensitive "contains" search
        const prismaChunks = await prisma.chunk.findMany({
          where: {
            ownerId: ownerId,
            content: {
              contains: queryText,
              mode: 'insensitive',
            },
          },
          take: topK * 2,
          include: {
            document: {
              select: { filename: true },
            },
          },
        });

        lexicalResults = prismaChunks.map((c) => ({
          id: c.id,
          content: c.content,
          pageNumber: c.pageNumber,
          chunkIndex: c.chunkIndex,
          documentId: c.documentId,
          filename: c.document.filename,
        }));
      }
    }

    // 4. Merge results using Reciprocal Rank Fusion (RRF)
    const K = 60;
    const fusionMap = {};

    // Rank semantic results
    semanticResults.forEach((doc, index) => {
      const id = doc.id;
      const rank = index + 1;
      const rrfContribution = 1 / (K + rank);

      fusionMap[id] = {
        id,
        content: doc.content,
        metadata: {
          filename: doc.metadata.filename || 'Unknown',
          page: doc.metadata.page || 1,
          chunk: doc.metadata.chunk || 0,
        },
        rrfScore: rrfContribution,
        semanticRank: rank,
        lexicalRank: null,
      };
    });

    // Rank lexical results
    lexicalResults.forEach((doc, index) => {
      const id = doc.id;
      const rank = index + 1;
      const rrfContribution = 1 / (K + rank);

      if (fusionMap[id]) {
        fusionMap[id].rrfScore += rrfContribution;
        fusionMap[id].lexicalRank = rank;
      } else {
        fusionMap[id] = {
          id,
          content: doc.content,
          metadata: {
            filename: doc.filename || 'Unknown',
            page: doc.pageNumber || 1,
            chunk: doc.chunkIndex || 0,
          },
          rrfScore: rrfContribution,
          semanticRank: null,
          lexicalRank: rank,
        };
      }
    });

    // Sort documents by final merged RRF score desc, then slice to topK
    const mergedResults = Object.values(fusionMap)
      .sort((a, b) => b.rrfScore - a.rrfScore)
      .slice(0, topK);

    logger.info(`Hybrid search yielded ${mergedResults.length} relevant chunks`);
    return mergedResults;
  } catch (error) {
    logger.error('Error during hybrid context retrieval', { error, queryText });
    throw error;
  }
}
