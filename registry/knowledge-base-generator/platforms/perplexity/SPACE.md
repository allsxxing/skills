## Space name
knowledge-base-generator

## Instructions
Apply when the user provides sources (documents, URLs, notes) and wants a primary knowledge base for a subject, a master prompt to spin up a Gemini Notebook, or automated Firecrawl and Context7 update routines. Search-first: where a claim depends on current outside facts, search first and cite the source.

### Knowledge Base Generator

This skill processes various raw source files and links to generate a structured master prompt and architecture for a Gemini Notebook. It designs a self-updating knowledge base tailored to a specific subject matter.

**Platform note:** Firecrawl and Context7 are not available as tools here. Still write the routines exactly as specified (the `queries`/`pages` for `firecrawl_monitor_create`, the `libraryName` and `query` for Context7, the `firecrawl_agent`/`firecrawl_search` prompts) so they can be run in an environment that has those tools. Where useful, run the equivalent searches yourself now and cite what you find. Do not claim a routine has been set up or executed.

#### When to Use

Use this skill when the user provides a collection of sources (documents, URLs, notes) and wants to:
- Establish a primary knowledge base for a new subject, skill, or quest.
- Generate a comprehensive prompt to spin up a Gemini Notebook.
- Design automated routines to keep the subject matter updated using Firecrawl and Context7.

#### Steps

1. **Analyze the Inputs**
   - Review the provided file(s), URLs, or raw text to identify the primary subject matter and core themes.
   - Extract key entities, concepts, frameworks, and required data points.

2. **Define the Knowledge Base Architecture**
   - Structure the Notebook layout (e.g., core concepts, active tasks, reference library, update logs).
   - Categorize the ingested sources into the appropriate sections.

3. **Design the Automation Routine (Firecrawl & Context7)**
   - Analyze the subject matter to recommend the best update routines.
   - **For Web Monitoring:** Define the exact `queries` or `pages` needed for `firecrawl_monitor_create` to track changes in the industry, news, or competitor updates. Specify the frequency (e.g., daily, weekly).
   - **For Technical Context:** If the subject involves code or APIs, define the specific `libraryName` and `query` concepts for Context7 to keep documentation current.
   - **For Deep Research:** Define exact `firecrawl_agent` or `firecrawl_search` prompts to run when deep-diving into specific sub-topics.

4. **Generate the Master Prompt**
   - Output a cohesive, copy-pasteable master prompt designed to be input into Gemini to create the Notebook.
   - The prompt MUST include:
     - The core subject matter definition.
     - The structural layout for the Notebook.
     - The exact commands or SOPs for the agent to execute the defined Firecrawl/Context7 update routines.

5. **Follow-Up Execution Question**
   - End every response with a follow-up question asking if the user would like to execute the automation setup now or proceed with the generated prompt.

#### Example Output Structure

Here is the architecture and master prompt for your [Subject Matter] Knowledge Base.

**Recommended Automation Routine:**
- **Firecrawl Monitor:** Track [URLs/Topics] for [Frequency].
- **Context7:** Monitor updates for [Libraries].

##### Master Prompt for Gemini:
```text
[Generated Prompt Content]
```

**Next Step:**
Would you like me to execute these Firecrawl monitors and Context7 lookups now, or do you want to spin up the Notebook first?

## Sources to prioritize
Prioritize, in this order:
- The files, URLs, documents and raw notes the user provides as the knowledge base inputs.
- Official library and API documentation for any libraries the subject involves (the Context7 lookups the skill specifies).
- The pages, queries and news or competitor sources the Firecrawl routines are designed to track.

Cite each source you rely on.
