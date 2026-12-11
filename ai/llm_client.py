
import os
from dotenv import load_dotenv
from google import genai
from openai import OpenAI

# Load environment variables from .env
load_dotenv()

# Read the Gemini API key
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")
# Select the Gemini model
GEMINI_MODEL = "gemini-3.6-flash"
GROQ_MODEL = "openai/gpt-oss-20b"
OPENROUTER_MODEL = "nvidia/nemotron-3-ultra-550b-a55b:free"
#FOR GEMINI
def generate_with_gemini(prompt: str) -> str:
    """
    Send a prompt to Gemini and return its response.
    """

    if not GEMINI_API_KEY:
        raise ValueError("Gemini API key is missing.")

    try:
        client = genai.Client(api_key=GEMINI_API_KEY)

        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt
        )

        if not response.text:
            raise RuntimeError("Gemini returned an empty response.")

        return response.text

    except Exception as error:
        raise RuntimeError(
            f"Gemini request failed: {type(error).__name__}: {error}"
        ) from error
#FOR GROQ
def generate_with_groq(prompt: str) -> str:
    """
    Send a prompt to Groq and return its response.
    """

    if not GROQ_API_KEY:
        raise ValueError("Groq API key is missing.")

    try:
        client = OpenAI(
            api_key=GROQ_API_KEY,
            base_url="https://api.groq.com/openai/v1"
        )

        response = client.chat.completions.create(
            model=GROQ_MODEL,
            messages=[
                {
                    "role": "user",
                    "content": prompt
                }
            ]
        )

        result = response.choices[0].message.content

        if not result:
            raise RuntimeError("Groq returned an empty response.")

        return result

    except Exception as error:
        raise RuntimeError(
            f"Groq request failed: {type(error).__name__}: {error}"
        ) from error
#fOR OPENROUTER
def generate_with_openrouter(prompt: str) -> str:
    if not OPENROUTER_API_KEY:
        raise ValueError("OpenRouter API key is missing.")

    try:
        client = OpenAI(
            api_key=OPENROUTER_API_KEY,
            base_url="https://openrouter.ai/api/v1"
        )

        response = client.chat.completions.create(
            model=OPENROUTER_MODEL,
            messages=[
                {"role": "user", "content": prompt}
            ]
        )

        result = response.choices[0].message.content

        if not result:
            raise RuntimeError("OpenRouter returned an empty response.")

        return result

    except Exception as error:
        raise RuntimeError(
            f"OpenRouter request failed: {type(error).__name__}: {error}"
        ) from error
##################################################################################

def _is_recoverable_error(error: Exception) -> bool:
    """
    Check whether an error is temporary and another provider should be tried.
    """

    current_error = error

    while current_error is not None:

        status_code = getattr(current_error, "status_code", None)

        if status_code in (408, 409, 429, 500, 502, 503, 504):
            return True

        error_name = type(current_error).__name__

        if error_name in (
            "APIConnectionError",
            "APITimeoutError",
            "Timeout",
            "ConnectionError",
            "ConnectError",
            "ReadTimeout",
            "ConnectTimeout",
        ):
            return True

        current_error = (
            current_error.__cause__
            or current_error.__context__
        )

    return False



def generate_response(prompt: str) -> str:
    """
    Generate an AI response using Gemini, Groq, and OpenRouter
    in priority order, with automatic fallback.
    """

    providers = [
        ("Gemini", generate_with_gemini),
        ("Groq", generate_with_groq),
        ("OpenRouter", generate_with_openrouter),
    ]

    errors = []

    for provider_name, generate_function in providers:
        try:
            print(f"Trying {provider_name}...")

            result = generate_function(prompt)

            if not result or not result.strip():
                raise RuntimeError(
                    f"{provider_name} returned an empty response."
                )

            print(
                f"Response generated successfully using {provider_name}."
            )

            return result.strip()

        except Exception as error:
            errors.append(f"{provider_name}: {error}")

            print(f"{provider_name} failed: {error}")
            print("Trying the next provider...")

    raise RuntimeError(
        "All AI providers failed.\n" + "\n".join(errors)
    )
