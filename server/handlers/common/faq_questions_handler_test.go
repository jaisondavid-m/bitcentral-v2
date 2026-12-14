package common

import (
	"encoding/json"
	"strings"
	"testing"
)

func TestFAQQuestionTextValidation(t *testing.T) {
	formattedQuestion := "  How do I register?\n    Follow-up details.  "
	if got, err := faqQuestionText(formattedQuestion); err != nil || got != formattedQuestion {
		t.Fatalf("faqQuestionText() = %q, %v; want original formatting preserved", got, err)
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

func TestParseFAQQuestionCSV(t *testing.T) {
	questions, err := parseFAQQuestionUpload(strings.NewReader("\ufeffquestion_text,source\r\n  First question?,unit 1\r\nSecond question?,unit 2\r\n"), ".csv")
	if err != nil {
		t.Fatalf("parseFAQQuestionUpload() error = %v", err)
	}
	if len(questions) != 2 || questions[0] != "  First question?" || questions[1] != "Second question?" {
		t.Fatalf("parseFAQQuestionUpload() = %#v; want original spacing preserved", questions)
	}

	multilineQuestions, err := parseFAQQuestionUpload(strings.NewReader("question_text\r\n\"First line?\r\n  Second line?\"\r\n"), ".csv")
	if err != nil {
		t.Fatalf("parseFAQQuestionUpload() multiline error = %v", err)
	}
	if len(multilineQuestions) != 1 || multilineQuestions[0] != "First line?\n  Second line?" {
		t.Fatalf("parseFAQQuestionUpload() multiline = %#v; want line break and indentation preserved", multilineQuestions)
	}

	if _, err := parseFAQQuestionUpload(strings.NewReader("question,source\nA question,unit 1\n"), ".csv"); err == nil {
		t.Fatal("parseFAQQuestionUpload() accepted a CSV without a question_text header")
	}
	if _, err := parseFAQQuestionUpload(strings.NewReader("question_text\n \n"), ".csv"); err == nil {
		t.Fatal("parseFAQQuestionUpload() accepted an empty question")
	}
}

func TestParseFAQQuestionJSON(t *testing.T) {
	for _, testCase := range []struct {
		input string
		want  []string
	}{
		{`[" First question? ", "Second question?"]`, []string{" First question? ", "Second question?"}},
		{`[{"question_text":" First question? "},{"question_text":"Second question?"}]`, []string{" First question? ", "Second question?"}},
		{`["First line?\n  Second line?"]`, []string{"First line?\n  Second line?"}},
	} {
		questions, err := parseFAQQuestionUpload(strings.NewReader(testCase.input), ".json")
		if err != nil {
			t.Fatalf("parseFAQQuestionUpload(%q) error = %v", testCase.input, err)
		}
		if len(questions) != len(testCase.want) {
			t.Fatalf("parseFAQQuestionUpload(%q) = %#v; want %#v", testCase.input, questions, testCase.want)
		}
		for index := range questions {
			if questions[index] != testCase.want[index] {
				t.Fatalf("parseFAQQuestionUpload(%q) = %#v; want %#v", testCase.input, questions, testCase.want)
			}
		}
	}

	if _, err := parseFAQQuestionUpload(strings.NewReader(`{"question_text":"not an array"}`), ".json"); err == nil {
		t.Fatal("parseFAQQuestionUpload() accepted an unsupported JSON shape")
	}
	if _, err := parseFAQQuestionUpload(strings.NewReader(`[" "]`), ".json"); err == nil {
		t.Fatal("parseFAQQuestionUpload() accepted an empty question")
	}
}

func TestParseFAQQuestionPaste(t *testing.T) {
	questions, err := parseFAQQuestionPaste("  First question?\r\n\r\n Second question? \n")
	if err != nil {
		t.Fatalf("parseFAQQuestionPaste() error = %v", err)
	}
	if len(questions) != 2 || questions[0] != "  First question?" || questions[1] != " Second question? " {
		t.Fatalf("parseFAQQuestionPaste() = %#v; want original spacing preserved", questions)
	}

	jsonQuestions, err := parseFAQQuestionPaste("[\n  \"First question?\",\n  \"Second question?\"\n]")
	if err != nil {
		t.Fatalf("parseFAQQuestionPaste() JSON error = %v", err)
	}
	if len(jsonQuestions) != 2 || jsonQuestions[0] != "First question?" || jsonQuestions[1] != "Second question?" {
		t.Fatalf("parseFAQQuestionPaste() JSON = %#v; want two questions", jsonQuestions)
	}

	formattedJSONQuestions, err := parseFAQQuestionPaste(`[ "First line?\n  Second line?  " ]`)
	if err != nil {
		t.Fatalf("parseFAQQuestionPaste() formatted JSON error = %v", err)
	}
	if len(formattedJSONQuestions) != 1 || formattedJSONQuestions[0] != "First line?\n  Second line?  " {
		t.Fatalf("parseFAQQuestionPaste() formatted JSON = %#v; want internal formatting preserved", formattedJSONQuestions)
	}

	if _, err := parseFAQQuestionPaste(" \n "); err == nil {
		t.Fatal("parseFAQQuestionPaste() accepted empty input")
	}
}

func TestParseFAQQuestionUploadLimits(t *testing.T) {
	questions := make([]string, maxFAQBulkUploadQuestions+1)
	for index := range questions {
		questions[index] = "Question"
	}
	data, err := json.Marshal(questions)
	if err != nil {
		t.Fatalf("json.Marshal() error = %v", err)
	}
	if _, err := parseFAQQuestionUpload(strings.NewReader(string(data)), ".json"); err == nil {
		t.Fatal("parseFAQQuestionUpload() accepted more than the maximum number of questions")
	}

	if _, err := parseFAQQuestionUpload(strings.NewReader(`["Question"]`), ".xml"); err == nil {
		t.Fatal("parseFAQQuestionUpload() accepted an unsupported file extension")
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
