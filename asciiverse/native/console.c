/* The Windows console while the program runs: UTF-8 for what it writes and
   gets, and everything as it was when it ends. Nothing elsewhere. */
#ifdef _WIN32
#include <stdlib.h>
#include <windows.h>

static UINT old_output, old_input;
static DWORD input_mode, output_mode;
static HANDLE input, output;
static BOOL has_input, has_output;

static void restore(void)
{
    if (has_input)
        SetConsoleMode(input, input_mode);
    if (has_output)
        SetConsoleMode(output, output_mode);
    if (old_output)
        SetConsoleOutputCP(old_output);
    if (old_input)
        SetConsoleCP(old_input);
}

__attribute__((constructor)) static void prepare(void)
{
    input = GetStdHandle(STD_INPUT_HANDLE);
    output = GetStdHandle(STD_OUTPUT_HANDLE);
    has_input = GetConsoleMode(input, &input_mode);
    has_output = GetConsoleMode(output, &output_mode);
    old_output = GetConsoleOutputCP();
    old_input = GetConsoleCP();
    SetConsoleOutputCP(CP_UTF8);
    SetConsoleCP(CP_UTF8);
    atexit(restore);
}
#else
typedef int nothing_to_do_here;
#endif
