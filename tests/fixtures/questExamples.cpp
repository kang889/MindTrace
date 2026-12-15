#include <cstdio>

static int climb(int n) {
    if (n <= 0) {
        std::printf("climb:%d:0\n", n);
        return 0;
    }
    int child = climb(n - 1);
    std::printf("climb:%d:%d\n", n, n + child);
    return n + child;
}

static int change(int& x) {
    x += 2;
    std::printf("ref:%d\n", x);
    return x;
}

int main() {
    int a[3] = {2, 5, 8};
    int total = 0;
    for (int i = 0; i < 3; ++i) {
        bool qualifies = a[i] > 4;
        if (qualifies) total += a[i];
        std::printf("treasure:%d:%d:%d\n", i, qualifies, total);
    }
    int dungeon = climb(3);
    std::printf("dungeon:%d\n", dungeon);
    int left = 3;
    int right = 7;
    int* p = &left;
    int* q = p;
    p = &right;
    std::printf("alias:%d:%d\n", p == &right, q == &left);
    *q = 5;
    std::printf("write:%d:%d\n", left, right);
    int result = change(right);
    std::printf("memory:%d\n", left + result);
}
