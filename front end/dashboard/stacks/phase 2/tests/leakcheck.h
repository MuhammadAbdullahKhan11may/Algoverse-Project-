// Force-included (/FI) by programs.test.mjs: counts live heap blocks and prints them when the program ends.
#include <cstdio>
#include <cstdlib>
#include <new>
#include <sstream>
static long g_live = 0;
void* operator new(std::size_t n) { ++g_live; void* p = std::malloc(n ? n : 1); if (!p) throw std::bad_alloc(); return p; }
void* operator new[](std::size_t n) { return operator new(n); }
void operator delete(void* p) noexcept { if (p) { --g_live; std::free(p); } }
void operator delete(void* p, std::size_t) noexcept { operator delete(p); }
void operator delete[](void* p) noexcept { operator delete(p); }
void operator delete[](void* p, std::size_t) noexcept { operator delete(p); }
// Formatting one number first makes the library create its cached locale facet before the baseline is taken.
struct LeakReport { long at; LeakReport() { { std::ostringstream o; o << 1; } at = g_live; } ~LeakReport() { std::fprintf(stderr, "live=%ld", g_live - at); } };
static LeakReport g_leakReport;
