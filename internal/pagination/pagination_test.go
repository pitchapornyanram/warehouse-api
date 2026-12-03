package pagination

import "testing"

func TestOffset(t *testing.T) {
    p := Params{
        Page:     3,
        PageSize: 20,
    }

    got := p.Offset()
    want := 40

    if got != want {
        t.Errorf("Offset() = %d, want %d", got, want)
    }
}