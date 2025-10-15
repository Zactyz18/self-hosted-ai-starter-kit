# RFP Report Generation - Cost Analysis Report

**Date:** January 2025  
**System:** RFP Document Analyzer with RAG (Retrieval-Augmented Generation)

---

## Executive Summary

This report provides a detailed cost analysis for generating automated RFP (Request for Proposal) analysis reports using OpenAI's language models and embeddings. Each report answers **26 predefined questions** about the RFP documents and generates an overall summary.

**Estimated Cost Range per Report:** $0.015 - $0.10 USD (depending on model selection and document size)

---

## 1. System Architecture Overview

### Document Processing Pipeline
1. **Document Upload** → User uploads RFP documents (PDFs, DOCs, etc.)
2. **Text Extraction** → Documents are converted to plain text
3. **Chunking** → Text is split into chunks of **500 tokens** with **50 token overlap**
4. **Embedding Generation** → Each chunk is embedded once and stored in Qdrant vector database
5. **Storage** → Embeddings are persisted (no re-embedding needed)

### Report Generation Pipeline
1. **Batch Creation** → User creates an RFP analysis batch with a snapshot of documents
2. **Question Processing** → 26 predefined questions are processed sequentially
3. **RAG Retrieval** → For each question:
   - Query is embedded (real-time)
   - Top **5 relevant chunks** are retrieved from Qdrant
   - Retrieved context + question sent to LLM
   - LLM generates answer
4. **Summary Generation** → Final overall summary of all documents
5. **Report Compilation** → All Q&A pairs + summary compiled into downloadable report

---

## 2. OpenAI Model Options & Pricing

### Chat Completion Models (for answering questions)

| Model | Input (per 1M tokens) | Output (per 1M tokens) | Context | Speed | Reasoning |
|-------|----------------------|------------------------|---------|-------|-----------|
| **GPT-5 Pro** | $15.00 | $120.00 | 400K | ●●●○○ | ●●●●● |
| **GPT-5** | $1.25 | $10.00 | 400K | ●●●○○ | ●●●○○ |
| **GPT-5 Mini** | $0.25 | $2.00 | 400K | ●●●○○ | ●●○○○ |
| **GPT-5 Nano** | $0.05 | $0.40 | 400K | ●●●●● | ●○○○○ |

*Knowledge cut-off: GPT-5 Pro/GPT-5 = Sep 30, 2024; Mini/Nano = May 31, 2024*

### Embedding Models (for document processing & query embedding)

| Model | Pricing (per 1M tokens) | Vector Dimensions | Use Case |
|-------|------------------------|-------------------|----------|
| **text-embedding-3-large** | $0.13 | 3,072 | Highest accuracy |
| **text-embedding-3-small** | $0.02 | 1,536 | Balanced performance |
| **text-embedding-ada-002** | $0.10 | 1,536 | Legacy (widely used) |

---

## 3. Cost Calculation Methodology

### A. Document Embedding (One-Time per Document)

**When:** Documents are embedded once during initial upload.  
**Frequency:** Only when new documents are added (not per report).

#### Example Calculation:
```
Average RFP Document: 10,000 tokens (≈ 40 pages)
Chunks generated: 10,000 ÷ 500 = 20 chunks

Embedding Cost (text-embedding-ada-002):
20 chunks × 500 tokens = 10,000 tokens
Cost = 10,000 ÷ 1,000,000 × $0.10 = $0.001 per document
```

**Important:** These embeddings are stored in Qdrant and reused for all future reports. This is a **one-time cost per document**, not a per-report cost.

### B. Report Generation Costs (Per Report)

Each report involves **27 LLM calls**:
- **26 predefined questions**
- **1 overall summary** ("Summarize all uploaded documents comprehensively")

#### Per-Question Token Usage:

**Input tokens per call:**
- Question text: ~30 tokens
- Retrieved context (5 chunks × 500 tokens): ~2,500 tokens
- System prompt: ~150 tokens
- **Total input: ~2,680 tokens**

**Output tokens per call:**
- Typical answer: ~300 tokens (concise answers)
- Detailed answer: ~600 tokens (comprehensive responses)
- **Average: ~400 tokens**

#### Query Embedding (Real-Time):

For each of the 27 questions, the query must be embedded to search Qdrant:
```
Query embedding: ~30 tokens per question
27 questions × 30 tokens = 810 tokens total

Cost (text-embedding-ada-002):
810 ÷ 1,000,000 × $0.10 = $0.000081 ≈ $0.0001 (negligible)
```

---

## 4. Complete Cost Scenarios

### Scenario 1: Budget-Friendly (GPT-5 Nano + ada-002)

**Configuration:**
- Chat Model: GPT-5 Nano ($0.05 input / $0.40 output per 1M)
- Embedding: text-embedding-ada-002 ($0.10 per 1M)
- Documents: 3 RFPs, 10,000 tokens each

**One-Time Document Embedding:**
```
3 documents × 10,000 tokens = 30,000 tokens
Cost = 30,000 ÷ 1,000,000 × $0.10 = $0.003
```

**Per Report Generation:**
```
27 calls × 2,680 input tokens = 72,360 tokens input
27 calls × 400 output tokens = 10,800 tokens output

Input cost:  72,360 ÷ 1,000,000 × $0.05 = $0.00362
Output cost: 10,800 ÷ 1,000,000 × $0.40 = $0.00432
Query embeddings: $0.0001

Total per report: $0.00804 ≈ $0.01
```

**First Report Total:** $0.003 (embedding) + $0.01 (generation) = **$0.013**  
**Subsequent Reports:** **$0.01** (embeddings already stored)

---

### Scenario 2: Balanced Performance (GPT-5 Mini + text-embedding-3-small)

**Configuration:**
- Chat Model: GPT-5 Mini ($0.25 input / $2.00 output per 1M)
- Embedding: text-embedding-3-small ($0.02 per 1M)

**One-Time Document Embedding:**
```
30,000 tokens ÷ 1,000,000 × $0.02 = $0.0006
```

**Per Report Generation:**
```
Input cost:  72,360 ÷ 1,000,000 × $0.25 = $0.01809
Output cost: 10,800 ÷ 1,000,000 × $2.00 = $0.02160
Query embeddings: 810 ÷ 1,000,000 × $0.02 = $0.00002

Total per report: $0.03971 ≈ $0.04
```

**First Report Total:** $0.0006 + $0.04 = **$0.04**  
**Subsequent Reports:** **$0.04**

---

### Scenario 3: High Quality (GPT-5 + text-embedding-3-large)

**Configuration:**
- Chat Model: GPT-5 ($1.25 input / $10.00 output per 1M)
- Embedding: text-embedding-3-large ($0.13 per 1M)

**One-Time Document Embedding:**
```
30,000 tokens ÷ 1,000,000 × $0.13 = $0.0039
```

**Per Report Generation:**
```
Input cost:  72,360 ÷ 1,000,000 × $1.25 = $0.09045
Output cost: 10,800 ÷ 1,000,000 × $10.00 = $0.10800
Query embeddings: 810 ÷ 1,000,000 × $0.13 = $0.0001

Total per report: $0.19855 ≈ $0.20
```

**First Report Total:** $0.0039 + $0.20 = **$0.20**  
**Subsequent Reports:** **$0.20**

---

### Scenario 4: Premium (GPT-5 Pro + text-embedding-3-large)

**Configuration:**
- Chat Model: GPT-5 Pro ($15.00 input / $120.00 output per 1M)
- Embedding: text-embedding-3-large ($0.13 per 1M)

**Per Report Generation:**
```
Input cost:  72,360 ÷ 1,000,000 × $15.00 = $1.0854
Output cost: 10,800 ÷ 1,000,000 × $120.00 = $1.2960

Total per report: $2.3814 ≈ $2.38
```

**First Report Total:** **$2.38**

---

## 5. Cost Comparison Table

### Per Report Cost (3 documents, 10K tokens each)

| Configuration | First Report | Additional Reports | Use Case |
|---------------|--------------|-------------------|----------|
| **GPT-5 Nano + ada-002** | $0.013 | $0.01 | High-volume, simple analysis |
| **GPT-5 Nano + embedding-3-small** | $0.01 | $0.01 | Cost-optimized |
| **GPT-5 Mini + ada-002** | $0.04 | $0.04 | **Recommended balance** |
| **GPT-5 Mini + embedding-3-small** | $0.04 | $0.04 | Better embeddings |
| **GPT-5 + embedding-3-large** | $0.20 | $0.20 | High-quality analysis |
| **GPT-5 Pro + embedding-3-large** | $2.38 | $2.38 | Critical RFPs only |

---

## 6. Scalability Analysis

### Document Size Variations

| Document Size | Pages | Tokens | Chunks | Embedding Cost (ada-002) |
|---------------|-------|--------|--------|--------------------------|
| **Small RFP** | 10 | 2,500 | 5 | $0.00025 |
| **Medium RFP** | 40 | 10,000 | 20 | $0.001 |
| **Large RFP** | 100 | 25,000 | 50 | $0.0025 |
| **Very Large RFP** | 200 | 50,000 | 100 | $0.005 |

**Note:** Generation cost per report remains relatively constant (based on 27 questions), as only top 5 chunks are retrieved per question regardless of total document size.

### Volume Discounts Scenario

**Monthly Report Generation (GPT-5 Mini):**

| Reports/Month | Cost per Report | Monthly Cost | Annual Cost |
|---------------|-----------------|--------------|-------------|
| 10 | $0.04 | $0.40 | $4.80 |
| 50 | $0.04 | $2.00 | $24.00 |
| 100 | $0.04 | $4.00 | $48.00 |
| 500 | $0.04 | $20.00 | $240.00 |
| 1,000 | $0.04 | $40.00 | $480.00 |

---

## 7. Technical Considerations

### RAG Workflow Details

1. **Vector Retrieval:** Top K=5 chunks retrieved per question
2. **Multiple Retrieval:** The LLM agent may make multiple retrieval calls per question if it needs more context (observed up to 2-3 retrievals per complex question)
3. **Token Efficiency:** 
   - Chunk size: 500 tokens
   - Overlap: 50 tokens (prevents context loss at boundaries)
   - Max context per question: 5 × 500 = 2,500 tokens

### Cost Optimization Strategies

1. **Use GPT-5 Nano for:**
   - Straightforward questions with clear answers in documents
   - High-volume processing
   - Initial analysis passes

2. **Use GPT-5 Mini for:**
   - Standard RFP analysis (recommended)
   - Questions requiring moderate reasoning
   - Production use cases

3. **Use GPT-5 or GPT-5 Pro for:**
   - Complex analysis requiring deep reasoning
   - Critical/high-value RFPs
   - Questions needing synthesis across multiple documents

4. **Embedding Model Selection:**
   - **text-embedding-3-small**: Best cost-to-performance ratio
   - **text-embedding-ada-002**: Proven, widely used, good middle ground
   - **text-embedding-3-large**: Use only if retrieval accuracy is critical

---

## 8. Hidden Costs & Considerations

### Infrastructure Costs (Self-Hosted)
- **Qdrant Vector Database:** Free (self-hosted)
- **PostgreSQL:** Free (self-hosted)
- **n8n Automation:** Free (self-hosted)
- **Storage:** Minimal (embeddings + metadata)

### Additional OpenAI Costs Not Included
- Document text extraction (if using OpenAI for OCR): Variable
- Fine-tuning (if customizing models): One-time cost
- Embeddings for initial document corpus: Covered in "one-time" costs above

---

## 9. Recommendations

### For Most Users (Recommended Configuration)
```
Chat Model: GPT-5 Mini
Embedding Model: text-embedding-3-small
Estimated Cost: $0.04 per report
```

**Rationale:**
- Excellent balance of cost and quality
- Suitable for 90% of RFP analysis needs
- Fast processing (high speed rating)
- Low enough cost to run frequently

### For High-Volume/Budget Operations
```
Chat Model: GPT-5 Nano
Embedding Model: text-embedding-3-small
Estimated Cost: $0.01 per report
```

### For Critical/Complex RFPs
```
Chat Model: GPT-5
Embedding Model: text-embedding-3-large
Estimated Cost: $0.20 per report
```

---

## 10. Cost Tracking Implementation

### Recommended Monitoring
1. Track actual token usage per report
2. Log costs to database (`rfp_analysis_batches` table)
3. Monitor OpenAI usage dashboard
4. Set up cost alerts for anomalies

### Database Schema Addition
```sql
ALTER TABLE rfp_analysis_batches 
ADD COLUMN input_tokens INTEGER DEFAULT 0,
ADD COLUMN output_tokens INTEGER DEFAULT 0,
ADD COLUMN embedding_tokens INTEGER DEFAULT 0,
ADD COLUMN estimated_cost_usd DECIMAL(10,4) DEFAULT 0.00;
```

---

## 11. Conclusion

The RFP Document Analyzer provides highly cost-effective automated analysis, with per-report costs ranging from **$0.01 to $0.20** for typical use cases. The system's architecture—storing embeddings once and reusing them for multiple reports—significantly reduces ongoing costs.

### Key Takeaways:
- ✅ **Embeddings are one-time costs** per document (not per report)
- ✅ **Report generation is consistent** at ~27 LLM calls
- ✅ **Recommended configuration** costs ~$0.04 per report
- ✅ **Scales efficiently** for high-volume use cases
- ✅ **Flexible model selection** allows cost-quality tradeoffs

### Next Steps:
1. Implement token usage tracking in n8n workflows
2. Test with actual RFP documents to validate estimates
3. Monitor first 10-20 reports to establish baseline
4. Adjust model selection based on quality requirements

---

**Report Version:** 1.0  
**Last Updated:** January 2025  
**Sources:** OpenAI API Pricing (openai.com/api/pricing), System Architecture Analysis


