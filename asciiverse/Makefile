# mirror-maze as one native program: the game's TypeScript, its levels and
# asciiverse/native joined into one module (needs Node and `npm ci
# --ignore-scripts`), compiled to bytecode by QuickJS-ng's qjsc into a C
# program. Run from the repo root:
#
#   make -f asciiverse/Makefile          # out/mirror-maze
#
# CC, CFLAGS, LDFLAGS, HOSTCC, WINDRES, EXE (.exe for Windows) and VERSION can
# be set from outside. `bundle` makes only the module, for a machine that has
# Node to hand to one that has not.

CC ?= cc
HOSTCC ?= cc
CFLAGS ?= -O2
LDFLAGS ?=
VERSION ?= dev
EXE ?=
WINDRES ?=

Q := asciiverse/quickjs
N := asciiverse/native
QNAMES := quickjs libregexp libunicode dtoa quickjs-libc
QDEFS := -D_GNU_SOURCE -DCONFIG_VERSION=\"0.17.0\"
B := build
HOBJ := $(QNAMES:%=$(B)/host/%.o)
TOBJ := $(QNAMES:%=$(B)/target/%.o) $(if $(WINDRES),$(B)/target/windows.o)

all: out/mirror-maze$(EXE)

bundle: $(B)/mirror_maze.mjs

$(B)/mirror_maze.mjs: $(wildcard src/*.ts levels/*.txt $(N)/*.ts $(N)/node/*.ts) $(N)/bundle.mjs
	node $(N)/bundle.mjs $@ "$(VERSION)"

$(B)/host/%.o: $(Q)/%.c
	@mkdir -p $(B)/host
	$(HOSTCC) -O2 $(QDEFS) -c -o $@ $<

$(B)/target/%.o: $(Q)/%.c
	@mkdir -p $(B)/target
	$(CC) $(CFLAGS) $(QDEFS) -I$(Q) -c -o $@ $<

$(B)/target/windows.o: $(N)/windows.rc $(N)/windows.manifest
	@mkdir -p $(B)/target
	$(WINDRES) -I $(N) -o $@ $<

$(B)/qjsc: $(Q)/qjsc.c $(HOBJ)
	$(HOSTCC) -O2 $(QDEFS) -o $@ $(Q)/qjsc.c $(HOBJ) -lm -lpthread

$(B)/mirror_maze.c: $(B)/mirror_maze.mjs $(B)/qjsc
	$(B)/qjsc -e -m -N mirror_maze -o $@ $(B)/mirror_maze.mjs

out/mirror-maze$(EXE): $(B)/mirror_maze.c $(N)/console.c $(TOBJ)
	mkdir -p out
	$(CC) $(CFLAGS) $(QDEFS) -I$(Q) $(LDFLAGS) -o $@ $(B)/mirror_maze.c $(N)/console.c $(TOBJ) -lm -lpthread

clean:
	rm -rf $(B) out

.PHONY: all bundle clean
