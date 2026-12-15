// Trusted C++17 oracle. Inserted checkpoint calls are excluded from the submitted fragments.
#include <cstdio>

static void checkpoint(const char* label, int a, int b = 0) {
    std::printf("%s %d %d\n", label, a, b);
}
static void mixed() {
    int a[3] = {2, 5, 8};
    int sum = 0;
    for (int i = 0; i < 3; i++) {
        checkpoint("for", i, sum);
        if (a[i] > 4) {
            sum += a[i];
            checkpoint("sum", i, sum);
        }
    }
    int j = 0;
    while (j < 2) {
        a[j] += sum;
        checkpoint("write", j, a[j]);
        ++j;
    }
    if (sum < 0) a[0] = 0;
    else a[2] -= 1;
    checkpoint("final", a[0], a[2]);
}
static int down(int n, int& total) {
    int local = n * 2;
    checkpoint("enter", n, local);
    if (n == 0) return total;
    total += local;
    checkpoint("ref", local, total);
    int child = down(n - 1, total);
    int result = child + local;
    checkpoint("unwind", n, result);
    return result;
}
static void memory() {
    int a = 3, b = 7;
    int* p = &a;
    int* q = p;
    p = &b;
    *q = 6;
    *p = 9;
    checkpoint("alias", a, b);
    int result = down(2, a);
    checkpoint("final", a, result);
}
static int grow(int v, int& dst) {
    ++v;
    dst += v;
    checkpoint("parameter", v, dst);
    return v;
}
static int combined() {
    int a[2] = {3, 8};
    int total = 0;
    int* p = &total;
    int start = 4;
    for (int i = 0; i < 2; ++i) {
        if (a[i] > 5) {
            int value = grow(start, total);
            a[i] += value;
            checkpoint("combined array", a[i], start);
            *p += a[i];
            checkpoint("combined total", total, start);
        }
    }
    return total + start;
}
int main() {
    mixed();
    memory();
    checkpoint("combined return", combined());
}
