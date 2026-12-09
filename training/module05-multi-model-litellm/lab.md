---
sidebar_position: 6
title: "Challenge Lab"
pagination_label: "Module 05: Model Configuration & LiteLLM — 🧪 Challenge Lab"
---

import { ChainSetup } from '../_chain-setup-snippet.mdx';

# Lab 05 Challenge: Professional Model Configuration, Resiliency & Portability

## Goal
In this lab, you will upgrade your **"Support Analyzer"** agent to a production-ready state, in place -- keeping its Module 04 structured-output contract (`SupportAnalysis`, `output_schema`, `output_key`) fully working. You will learn how to implement advanced retry logic using a custom `Gemini` subclass and how to provide a multi-model fallback using `LiteLlm`, layered on top of the agent you already built.

## Prerequisites

<ChainSetup module={4} project="support_analyzer" />

1.  **Navigate to your `support_analyzer` project and install LiteLLM:**
    ```shell
    cd /path/to/your/adk-training/support_analyzer
    uv add "litellm==1.96.0"
    ```
    > **Note:** We pin to `litellm==1.96.0` here. Newer `litellm` releases (1.97.0+, as of this writing) have known issues on Python 3.10 — 1.98.0 raises `ImportError: cannot import name 'NotRequired' from 'typing'` the moment the `LiteLlm` model path is actually exercised, and 1.97.0 hits an unrelated Pydantic model-definition error. `1.96.0` has been verified to work cleanly with `google-adk` on Python 3.10.

## Lab Tasks

1.  **Create a Resilient Subclass:**
    *   In your `support_analyzer/agent.py`, create a class named `ResilientGemini` that inherits from `Gemini`.
    *   Override the `api_client` property.
    *   Configure it with a `HttpRetryOptions` policy: `max_delay=10`, `exp_base=2.0`, and `jitter=0.5`.

2.  **Implement Multi-Model Fallback:**
    *   Update your agent's `model` logic.
    *   If the environment variable `USE_LOCAL_MODEL` is set to `"1"`, use `LiteLlm` with `ollama_chat/mistral`.
    *   Otherwise, use your new `ResilientGemini` class.

3.  **Keep the Module 04 structured output intact:**
    *   Your `SupportAnalysis` Pydantic model, `output_schema=SupportAnalysis`, and `output_key="last_ticket_analysis"` from Module 04 should still be set on `root_agent` -- you're only changing *which model* powers the agent, not the fact that it returns structured JSON.

4.  **Verify the Configuration:**
    *   Run the agent using `uv run adk run support_analyzer`.
    *   Verify it still returns a schema-conforming JSON response, exactly like it did at the end of Module 04. (Note: You won't "see" the retries unless a network error occurs, but your code is now protected!).

### Python Approach (Primary)
Modify `agent.py` to use the advanced configuration patterns, on top of the `SupportAnalysis` schema you already built in Module 04.

```python
import os
from functools import cached_property
from pydantic import BaseModel
from google.adk import Agent
from google.adk.models import Gemini
from google.adk.models.lite_llm import LiteLlm
from google.genai import Client, types

# Carried over from Module 04 -- keep this working!
class SupportAnalysis(BaseModel):
    category: str
    sentiment: str
    summary: str

# TODO: Step 1 - Define the ResilientGemini subclass
class ResilientGemini(Gemini):
    @cached_property
    def api_client(self) -> Client:
        # TODO: Implement Client with HttpRetryOptions
        pass

# TODO: Step 2 - Implement the model selection logic
if os.getenv("USE_LOCAL_MODEL") == "1":
    # Use LiteLLM
    model_to_use = ...
else:
    # Use your ResilientGemini
    model_to_use = ...

root_agent = Agent(
    name="support_analyzer_agent",
    model=model_to_use,
    instruction="Analyze customer support issues.",
    output_schema=SupportAnalysis,  # TODO: Keep this from Module 04
    output_key="last_ticket_analysis",  # TODO: Keep this from Module 04
)
```

## Self-Reflection Questions
- Why is "Jitter" important in a retry policy for a high-traffic production application?
- What are the advantages of centralizing model configuration in a subclass instead of passing parameters to every agent instance?
- In which scenario would you prefer using the native `Gemini` class over the `LiteLlm` abstraction?

<hr/>

### 🔐 Reference Solution Vault

<SolutionVault moduleNumber="05">

# Lab 05 Solution: Professional Model Configuration, Resiliency & Portability

## Goal

In this lab, you learned how to transition from simple string-based model selection to a professional, enterprise-grade configuration using `Gemini` subclasses and `LiteLlm` abstractions -- while keeping the Module 04 structured-output contract (`SupportAnalysis`, `output_schema`, `output_key`) fully intact. The model-resiliency features and the structured-output feature are independent and layer on top of each other cleanly.

### `support_analyzer/agent.py`

Here is the complete code implementing the resilient subclass and the multi-model fallback logic, built on top of the `SupportAnalysis` schema from Module 04:

```python
import os
from functools import cached_property
from pydantic import BaseModel
from google.adk import Agent
from google.adk.models import Gemini
from google.adk.models.lite_llm import LiteLlm
from google.genai import Client, types

# Structured output schema (carried over from Module 04)
class SupportAnalysis(BaseModel):
    category: str
    sentiment: str
    summary: str

# Step 1: Define the ResilientGemini subclass
class ResilientGemini(Gemini):
    """
    Expert pattern: Subclass Gemini to centralize production configurations
    like project, location, and advanced retry logic.
    """
    @cached_property
    def api_client(self) -> Client:
        return Client(
            project=os.environ.get("GOOGLE_CLOUD_PROJECT"),
            location="us-central1",
            http_options=types.HttpOptions(
                retry_options=types.HttpRetryOptions(
                    max_delay=10, # Max seconds to wait between retries
                    exp_base=2.0,  # Base for exponential backoff
                    jitter=0.5,    # Jitter to prevent thundering herd
                )
            ),
        )

# Step 2: Implement the model selection logic
# This allows developers to toggle between cloud and local models via env vars.
if os.getenv("USE_LOCAL_MODEL") == "1":
    # Use LiteLLM abstraction for local development with Ollama
    model_to_use = LiteLlm(model="ollama_chat/mistral")
else:
    # Use the professional, native Gemini subclass for production
    model_to_use = ResilientGemini(model="gemini-3.8-flash")

root_agent = Agent(
    name="support_analyzer_agent",
    model=model_to_use,
    description="An agent that categorizes customer support tickets and extracts sentiment.",
    instruction="""
      You are an expert customer support analyzer. Your task is to:
      1. Determine the category of the user's issue ("billing", "technical", or "general").
      2. Analyze the sentiment of the message ("positive", "negative", or "neutral").
      3. Write a concise, 1-sentence summary of the user's issue.

      You MUST respond only with a JSON object matching the requested schema. Do not try to solve their problem.
    """,
    output_schema=SupportAnalysis,  # Keep the Module 04 structured-output contract
    output_key="last_ticket_analysis",  # Automatically save the JSON to session state
)
```

### Key Takeaways Explained

1.  **Centralization via Subclassing:** By creating `ResilientGemini`, you avoid repeating complex `HttpRetryOptions` for every agent in your codebase. If you need to change the region from `us-central1` to `global`, you only update it in one place.
2.  **The Thundering Herd Problem:** By adding `jitter=0.5`, you ensure that if multiple agent requests fail at the same time, they won't all retry at the exact same millisecond, which helps prevent overwhelming your API backend.
3.  **Environment-Driven Architecture:** Using `os.getenv("USE_LOCAL_MODEL")` makes your code highly portable. You can run it on your laptop using Ollama and then deploy it to the cloud without changing a single line of code—only the environment variables change.
4.  **Model Configuration Is Orthogonal to Output Structure:** Notice that `output_schema` and `output_key` are set on the `Agent` itself, not on the model. This is why swapping `model_to_use` between `ResilientGemini` and `LiteLlm` has no effect on the structured-output behavior you built in Module 04 -- the agent still validates and stores the `SupportAnalysis` JSON in `last_ticket_analysis` regardless of which model backend answers the request.

### Self-Reflection Answers

1.  **Why is "Jitter" important in a retry policy for a high-traffic production application?**
    *   **Answer:** Without jitter, multiple failed requests would retry at the exact same intervals (e.g., exactly after 1s, 2s, 4s). In a high-traffic system, this creates "spikes" of traffic that can re-trigger rate limits or crash a recovering service. Jitter adds a random offset to each retry, spreading the load evenly over time.

2.  **What are the advantages of centralizing model configuration in a subclass instead of passing parameters to every agent instance?**
    *   **Answer:** It follows the DRY (Don't Repeat Yourself) principle. It makes the code easier to maintain, reduces the risk of configuration errors (e.g., having different retry policies in different agents), and allows for global changes (like swapping the production GCP project) to be made instantaneously across the entire system.

3.  **In which scenario would you prefer using the native `Gemini` class over the `LiteLlm` abstraction?**
    *   **Answer:** Use the native `Gemini` class when you are building a production system on Google Cloud and need the highest performance, lowest latency, and access to Gemini-specific features (like native speech config, context caching, or advanced grounding) that might not be fully mapped or supported by the general LiteLLM abstraction.

</SolutionVault>
