export default
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://readlingoflow.com/schemas/personalized-article.v1.json",
  "title": "LingoFlow Personalized Article Schema v1",
  "description": "Versioned structured JSON contract for semi-automatic AI-generated personalized reading articles in LingoFlow V0.9.8 Phase 1. Character offsets are intentionally omitted from AI output and deterministically computed locally.",
  "type": "object",
  "additionalProperties": false,
  "required": [
    "schemaVersion",
    "articleId",
    "contentVersion",
    "title",
    "summary",
    "suggestedLevel",
    "levelRationale",
    "genre",
    "topic",
    "paragraphs",
    "paragraphTranslations",
    "targetVocabulary",
    "contextGlossary",
    "exercises",
    "aiDisclosure"
  ],
  "properties": {
    "schemaVersion": {
      "const": "lingoflow.personalized-article.v1"
    },
    "articleId": {
      "type": "string",
      "pattern": "^[a-z0-9][a-z0-9._-]{2,80}$"
    },
    "contentVersion": {
      "type": "string",
      "pattern": "^[0-9]+\\.[0-9]+\\.[0-9]+$"
    },
    "title": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "en",
        "zh"
      ],
      "properties": {
        "en": {
          "type": "string",
          "minLength": 2,
          "maxLength": 140
        },
        "zh": {
          "type": "string",
          "minLength": 1,
          "maxLength": 140
        }
      }
    },
    "summary": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "en",
        "zh"
      ],
      "properties": {
        "en": {
          "type": "string",
          "minLength": 10,
          "maxLength": 400
        },
        "zh": {
          "type": "string",
          "minLength": 5,
          "maxLength": 400
        }
      }
    },
    "suggestedLevel": {
      "type": "string",
      "enum": [
        "A1",
        "A2",
        "B1",
        "B2",
        "C1"
      ]
    },
    "levelRationale": {
      "type": "string",
      "minLength": 10,
      "maxLength": 600
    },
    "genre": {
      "type": "string",
      "enum": [
        "story",
        "dialogue",
        "knowledge",
        "workplace",
        "opinion"
      ]
    },
    "topic": {
      "type": "string",
      "minLength": 1,
      "maxLength": 120
    },
    "targetWordCount": {
      "type": "integer",
      "minimum": 60,
      "maximum": 1500
    },
    "paragraphs": {
      "type": "array",
      "minItems": 1,
      "maxItems": 24,
      "items": {
        "type": "string",
        "minLength": 10
      }
    },
    "paragraphTranslations": {
      "type": "array",
      "minItems": 1,
      "maxItems": 24,
      "items": {
        "type": "string",
        "minLength": 5
      }
    },
    "targetVocabulary": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "requested",
        "used",
        "unused"
      ],
      "properties": {
        "requested": {
          "type": "array",
          "items": {
            "type": "string",
            "minLength": 1,
            "maxLength": 80
          }
        },
        "used": {
          "type": "array",
          "items": {
            "type": "object",
            "additionalProperties": false,
            "required": [
              "target",
              "formsUsed"
            ],
            "properties": {
              "target": {
                "type": "string",
                "minLength": 1,
                "maxLength": 80
              },
              "formsUsed": {
                "type": "array",
                "minItems": 1,
                "items": {
                  "type": "string",
                  "minLength": 1,
                  "maxLength": 80
                }
              },
              "note": {
                "type": "string",
                "maxLength": 240
              }
            }
          }
        },
        "unused": {
          "type": "array",
          "items": {
            "type": "object",
            "additionalProperties": false,
            "required": [
              "target",
              "reason"
            ],
            "properties": {
              "target": {
                "type": "string",
                "minLength": 1,
                "maxLength": 80
              },
              "reason": {
                "type": "string",
                "minLength": 4,
                "maxLength": 240
              }
            }
          }
        }
      }
    },
    "contextGlossary": {
      "type": "array",
      "minItems": 1,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": [
          "id",
          "isTarget",
          "kind",
          "lemma",
          "surface",
          "partOfSpeech",
          "paragraphIndex",
          "sourceSentence",
          "meaningZh"
        ],
        "properties": {
          "id": {
            "type": "string",
            "minLength": 2,
            "maxLength": 80
          },
          "target": {
            "type": [
              "string",
              "null"
            ],
            "maxLength": 80
          },
          "isTarget": {
            "type": "boolean"
          },
          "kind": {
            "type": "string",
            "enum": [
              "word",
              "phrase"
            ]
          },
          "lemma": {
            "type": "string",
            "minLength": 1,
            "maxLength": 80
          },
          "surface": {
            "type": "string",
            "minLength": 1,
            "maxLength": 80
          },
          "partOfSpeech": {
            "type": "string",
            "minLength": 1,
            "maxLength": 40
          },
          "paragraphIndex": {
            "type": "integer",
            "minimum": 0
          },
          "sourceSentence": {
            "type": "string",
            "minLength": 5
          },
          "occurrenceIndex": {
            "type": "integer",
            "minimum": 0
          },
          "contextSnippet": {
            "type": "string",
            "minLength": 3,
            "maxLength": 160
          },
          "meaningZh": {
            "type": "string",
            "minLength": 1,
            "maxLength": 240
          },
          "usageNoteZh": {
            "type": "string",
            "maxLength": 300
          }
        }
      }
    },
    "exercises": {
      "type": "array",
      "minItems": 1,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": [
          "id",
          "paragraphIndex",
          "sourceSentence",
          "promptZh",
          "chunks"
        ],
        "properties": {
          "id": {
            "type": "string",
            "minLength": 2,
            "maxLength": 80
          },
          "paragraphIndex": {
            "type": "integer",
            "minimum": 0
          },
          "sourceSentence": {
            "type": "string",
            "minLength": 5
          },
          "promptZh": {
            "type": "string",
            "minLength": 4,
            "maxLength": 300
          },
          "chunks": {
            "type": "array",
            "minItems": 2,
            "maxItems": 14,
            "items": {
              "type": "string",
              "minLength": 1
            }
          },
          "focusTerms": {
            "type": "array",
            "items": {
              "type": "string",
              "minLength": 1,
              "maxLength": 80
            }
          },
          "rationaleZh": {
            "type": "string",
            "maxLength": 240
          }
        }
      }
    },
    "aiDisclosure": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "generatedByAi",
        "statementZh",
        "statementEn",
        "notCertifiedCefr"
      ],
      "properties": {
        "generatedByAi": {
          "const": true
        },
        "modelHint": {
          "type": "string",
          "maxLength": 120
        },
        "statementZh": {
          "type": "string",
          "minLength": 8,
          "maxLength": 300
        },
        "statementEn": {
          "type": "string",
          "minLength": 10,
          "maxLength": 300
        },
        "notCertifiedCefr": {
          "const": true
        }
      }
    }
  }
}
