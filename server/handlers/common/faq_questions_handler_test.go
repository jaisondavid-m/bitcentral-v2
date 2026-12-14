package common

import (
	"strings"
	"testing"
)

func TestFAQQuestionTextValidation(t *testing.T) {
	if got, err := faqQuestionText("  How do I register?  "); err != nil || got != "How do I register?" {
		t.Fatalf("faqQuestionText() = %q, %v; want trimmed question", got, err)
	}

	if _, err := faqQuestionText(" \n "); err == nil {
		t.Fatal("faqQuestionText() accepted an empty question")
	}

	if _, err := faqQuestionText(strings.Repeat("a", maxFAQTextLength+1)); err == nil {
		t.Fatal("faqQuestionText() accepted a question exceeding the maximum length")
	}

	if _, err := faqQuestionText(strings.Repeat("界", maxFAQTextLength)); err != nil {
		t.Fatalf("faqQuestionText() rejected a valid Unicode question: %v", err)
	}
}

func TestFAQTitleValidation(t *testing.T) {
	if got, err := faqTitle("  Academic Resources "); err != nil || got != "Academic Resources" {
		t.Fatalf("faqTitle() = %q, %v; want trimmed title", got, err)
	}

	if _, err := faqTitle(strings.Repeat("a", 121)); err == nil {
		t.Fatal("faqTitle() accepted a title exceeding the maximum length")
	}
}

func TestFAQTableNameAllowlist(t *testing.T) {
	for _, table := range []string{"faq_question_cards", "faq_question_levels"} {
		if got, ok := faqTableName(table); !ok || got != table {
			t.Errorf("faqTableName(%q) = %q, %t; want allowlisted table", table, got, ok)
		}
	}

	if got, ok := faqTableName("faq_question_cards; DROP TABLE users"); ok {
		t.Errorf("faqTableName() accepted an unsupported table: %q", got)
	}
}
