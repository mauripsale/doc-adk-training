#!/usr/bin/env python3
"""
ADK Curriculum Solution Code Quality Suite
Extracts and validates all Python code blocks across curriculum lab-solution.md files.
Performs:
  - Layer 1: AST / Syntax Analysis (Python 3.10+ compliance, dedented)
  - Layer 2: ADK 2.0 Import & Symbol Resolution
  - Layer 3: 1:1 <SolutionVault> vs. lab-solution.md Python Code Parity
"""

import ast
import argparse
import importlib
import importlib.util
import os
import re
import sys
import textwrap
from pathlib import Path
from typing import List, Tuple, Dict, Any

# Ensure mock credentials exist in environment so ADK doesn't fail on missing keys
os.environ.setdefault("GOOGLE_API_KEY", "mock-ci-api-key-for-testing")
os.environ.setdefault("GOOGLE_GENAI_USE_VERTEXAI", "0")
os.environ.setdefault("VERTEX_AI_PROJECT_ID", "mock-ci-project")
os.environ.setdefault("VERTEX_AI_LOCATION", "us-central1")


def extract_python_blocks(markdown_path: Path) -> List[Tuple[int, str]]:
    """
    Extracts all ```python ... ``` code blocks from a markdown file.
    Returns a list of (start_line_number, code_string).
    """
    content = markdown_path.read_text(encoding="utf-8")
    lines = content.splitlines()
    
    blocks = []
    in_block = False
    current_block = []
    start_line = 0
    
    for idx, line in enumerate(lines, 1):
        stripped = line.strip()
        if not in_block and stripped in ("```python", "```py"):
            in_block = True
            current_block = []
            start_line = idx + 1
        elif in_block and stripped == "```":
            in_block = False
            code_text = "\n".join(current_block)
            # Dedent code block to account for markdown list indentation
            dedented_code = textwrap.dedent(code_text)
            if dedented_code.strip():
                blocks.append((start_line, dedented_code))
            current_block = []
        elif in_block:
            current_block.append(line)
            
    return blocks


def verify_syntax(code: str, file_path: Path, start_line: int) -> Tuple[bool, str, ast.AST]:
    """
    Layer 1: Parses code with ast.parse to detect syntax and indentation errors.
    """
    try:
        tree = ast.parse(code, filename=str(file_path))
        return True, "", tree
    except SyntaxError as err:
        err_line = (start_line + err.lineno - 1) if err.lineno else start_line
        msg = f"SyntaxError at line {err_line}: {err.msg}"
        if err.text:
            msg += f"\n  --> {err.text.strip()}"
        return False, msg, None


def extract_imports(tree: ast.AST) -> List[Tuple[str, List[str]]]:
    """
    Extracts all import statements from the AST.
    Returns a list of (module_name, [imported_names]).
    """
    imports = []
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                imports.append((alias.name, []))
        elif isinstance(node, ast.ImportFrom):
            mod = ("." * (node.level or 0)) + (node.module or "")
            names = [alias.name for alias in node.names]
            imports.append((mod, names))
    return imports


def verify_imports(imports: List[Tuple[str, List[str]]], ignore_missing_optional: bool = False) -> List[str]:
    """
    Layer 2: Verifies that imported modules and symbols can be resolved.
    Skips local relative imports and lab-local companion files.
    """
    # Lab-specific local companion files created in multi-file capstone projects
    LOCAL_LAB_MODULES = {
        "tools", "custom_tools", "agent_setup", "my_module", "app", "agent",
        "webshop_data", "support_agent", "support_agent.agent", "threat_intel_agent",
        "mitigation_agent", "forensic_agent", "aegis_master", "common", "config",
        "firestore_provider", "user_simulator", "eval_helpers", "sdd_architect_agent"
    }

    errors = []
    for mod_name, symbols in imports:
        # Skip empty module names or relative imports / lab-local companion files
        root_pkg = mod_name.split(".")[0] if mod_name else ""
        if not mod_name or mod_name.startswith(".") or root_pkg in LOCAL_LAB_MODULES or mod_name in LOCAL_LAB_MODULES:
            continue
            
        try:
            # Special case for modules like locust that trigger gevent monkey patching in existing processes
            if mod_name == "locust" or mod_name.startswith("locust."):
                if importlib.util.find_spec(mod_name) is None:
                    errors.append(f"Missing dependency '{mod_name}': No module named '{mod_name}'")
                continue

            mod = importlib.import_module(mod_name)
            for sym in symbols:
                if sym == "*":
                    continue
                if not hasattr(mod, sym):
                    # Check if 'sym' is a submodule of 'mod_name' (e.g. from google.cloud import firestore, from vertexai import agent_engines)
                    try:
                        importlib.import_module(f"{mod_name}.{sym}")
                    except (ImportError, ModuleNotFoundError):
                        if not (ignore_missing_optional and any(p in f"{mod_name}.{sym}" for p in ["Workflow", "Context", "skills", "workflow"])):
                            errors.append(f"Symbol or submodule '{sym}' not found in module '{mod_name}'")
        except (ImportError, Exception) as e:
            err_str = str(e)
            # Check if this is an optional subsystem missing in local dev / specialized environment
            is_optional_extension = any(
                opt in err_str for opt in [
                    "No module named 'mcp'",
                    "No module named 'a2a'",
                    "No module named 'litellm'",
                    "No module named 'langchain_core'",
                    "No module named 'langchain_community'",
                    "No module named 'wikipedia'",
                    "No module named 'locust'",
                    "No module named 'google.cloud.bigquery_storage_v1'",
                    "No module named 'pyarrow'",
                    "LiteLLM support requires",
                    "requires Python 3.10",
                    "google.adk.skills",
                    "google.adk.tools.skill_toolset",
                    "google.adk.workflow",
                    "bigquery_agent_analytics_plugin",
                ]
            ) or any(
                opt in mod_name for opt in [
                    "google.adk.skills",
                    "google.adk.tools.skill_toolset",
                    "google.adk.workflow",
                    "google.adk.plugins.bigquery_agent_analytics_plugin",
                ]
            )
            if is_optional_extension and ignore_missing_optional:
                continue
                
            # If core ADK package is missing or renamed, flag it
            if mod_name.startswith("google.adk"):
                errors.append(f"Cannot import ADK module '{mod_name}': {e}")
            elif mod_name in ("pydantic", "fastapi", "uvicorn", "click") or not ignore_missing_optional:
                errors.append(f"Missing dependency '{mod_name}': {e}")
    return errors


def extract_vault_python_blocks(lab_path: Path) -> Tuple[bool, bool, List[Tuple[int, str]]]:
    """
    Extracts Python code blocks located inside <SolutionVault ...>...</SolutionVault> in lab.md.
    Returns (has_vault_tag, is_well_formed, list_of_(line_offset, dedented_code)).
    """
    if not lab_path.exists():
        return False, True, []
    content = lab_path.read_text(encoding="utf-8")
    has_tag = "<SolutionVault" in content or "</SolutionVault>" in content
    match = re.search(r"<SolutionVault\b.*?>([\s\S]*?)</SolutionVault>", content)
    if not match:
        return has_tag, not has_tag, []

    vault_start_line = content[: match.start(1)].count("\n") + 1
    vault_lines = match.group(1).splitlines()
    blocks: List[Tuple[int, str]] = []
    in_block = False
    current_block: List[str] = []
    start_line = 0

    for idx, line in enumerate(vault_lines):
        stripped = line.strip()
        if not in_block and stripped in ("```python", "```py"):
            in_block = True
            current_block = []
            start_line = vault_start_line + idx + 1
        elif in_block and stripped == "```":
            in_block = False
            dedented_code = textwrap.dedent("\n".join(current_block))
            if dedented_code.strip():
                blocks.append((start_line, dedented_code))
            current_block = []
        elif in_block:
            current_block.append(line)

    return True, True, blocks


def test_solution_file(file_path: Path, ignore_missing_optional: bool = False, verbose: bool = False) -> Dict[str, Any]:
    """
    Runs full verification on a single lab-solution.md file, including 1:1 parity
    with any <SolutionVault> block in the sibling lab.md file.
    """
    blocks = extract_python_blocks(file_path)
    result = {
        "file": file_path,
        "module": file_path.parent.name,
        "block_count": len(blocks),
        "passed": True,
        "errors": []
    }

    # Layer 3: Verify <SolutionVault> in sibling lab.md is well-formed and matches lab-solution.md 1:1
    lab_path = file_path.parent / "lab.md"
    has_vault, is_well_formed, vault_blocks = extract_vault_python_blocks(lab_path)
    if not is_well_formed:
        result["passed"] = False
        result["errors"].append("[SolutionVault Parity] Malformed or unclosed <SolutionVault> tag in lab.md")
    elif blocks and lab_path.exists() and not has_vault:
        result["passed"] = False
        result["errors"].append("[SolutionVault Parity] Missing <SolutionVault> in lab.md for technical module")
    elif has_vault:
        sol_norm = [code.strip() for _, code in blocks]
        vlt_norm = [code.strip() for _, code in vault_blocks]
        if len(sol_norm) != len(vlt_norm):
            result["passed"] = False
            result["errors"].append(
                f"[SolutionVault Parity] lab.md <SolutionVault> has {len(vlt_norm)} Python block(s), "
                f"expected {len(sol_norm)} matching lab-solution.md"
            )
        else:
            for idx, (s_code, (v_line, v_code)) in enumerate(zip(sol_norm, vault_blocks), 1):
                if s_code != v_code.strip():
                    result["passed"] = False
                    result["errors"].append(
                        f"[SolutionVault Parity @ lab.md:L{v_line}] Block {idx} in <SolutionVault> "
                        f"drifted from lab-solution.md Block {idx}"
                    )

    if not blocks:
        return result
        
    for block_idx, (start_line, code) in enumerate(blocks, 1):
        # Layer 1: Syntax
        ok, err_msg, tree = verify_syntax(code, file_path, start_line)
        if not ok:
            result["passed"] = False
            result["errors"].append(f"[Block {block_idx} @ L{start_line}] {err_msg}")
            continue
            
        # Layer 2: Imports
        imports = extract_imports(tree)
        import_errors = verify_imports(imports, ignore_missing_optional=ignore_missing_optional)
        if import_errors:
            result["passed"] = False
            for ie in import_errors:
                result["errors"].append(f"[Block {block_idx} @ L{start_line}] {ie}")
                
    return result


def main():
    parser = argparse.ArgumentParser(description="Test Python code blocks in ADK lab solutions.")
    parser.add_argument("--module", type=str, help="Target a specific module (e.g. module10)")
    parser.add_argument("--ignore-missing-optional", action="store_true", help="Ignore missing optional 3rd party packages in local dev")
    parser.add_argument("--verbose", "-v", action="store_true", help="Print verbose output")
    args = parser.parse_args()
    
    repo_root = Path(__file__).resolve().parent.parent
    training_dir = repo_root / "training"
    
    if not training_dir.exists():
        print(f"Error: Training directory not found at {training_dir}", file=sys.stderr)
        sys.exit(1)
        
    solution_files = sorted(training_dir.glob("**/lab-solution.md"))
    if args.module:
        solution_files = [f for f in solution_files if args.module in f.parent.name]
        
    if not solution_files:
        print(f"No lab-solution.md files found matching criteria.")
        sys.exit(0)
        
    print("=" * 80)
    print("ADK Curriculum Solution Code Quality Suite")
    print("=" * 80)
    
    total = len(solution_files)
    passed_count = 0
    failed_count = 0
    
    for file_path in solution_files:
        res = test_solution_file(file_path, ignore_missing_optional=args.ignore_missing_optional, verbose=args.verbose)
        mod_name = res["module"]
        blocks = res["block_count"]
        
        if res["passed"]:
            passed_count += 1
            print(f"[PASS] {mod_name} ({blocks} code block{'s' if blocks != 1 else ''})")
        else:
            failed_count += 1
            print(f"[FAIL] {mod_name} ({blocks} code block{'s' if blocks != 1 else ''})")
            for err in res["errors"]:
                print(f"       ERROR: {err}")
                
    print("-" * 80)
    print(f"Summary: {passed_count}/{total} modules passed ({(passed_count/total)*100:.1f}%)")
    print("=" * 80)
    
    if failed_count > 0:
        sys.exit(1)
    else:
        sys.exit(0)


if __name__ == "__main__":
    main()
