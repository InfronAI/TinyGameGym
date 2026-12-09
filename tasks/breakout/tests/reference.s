# Fold / Breakout. LLVM WebAssembly assembly for the WASM-4 ABI.
# Palette and framebuffer are in the imported linear memory.

	.text
	.globaltype	__stack_pointer, i32
	.functype	wall_velocity (i32, i32) -> (i32)
	.functype	brick_color (i32) -> (i32)
	.functype	spark_radius (i32) -> (i32)
	.functype	start () -> ()
	.functype	reset () -> ()
	.functype	update () -> ()
	.functype	tone (i32, i32, i32, i32) -> ()
	.import_module	tone, env
	.import_name	tone, tone
	.functype	label (i32, i32, i32, i32, i32) -> ()
	.functype	box (i32, i32, i32, i32, i32) -> ()
	.section	.text.wall_velocity,"",@
	.hidden	wall_velocity
	.globl	wall_velocity
	.type	wall_velocity,@function
wall_velocity:
	.functype	wall_velocity (i32, i32) -> (i32)
	i32.const	0
	local.get	1
	i32.sub
	local.get	1
	local.get	0
	local.get	1
	i32.add
	i32.const	-154
	i32.add
	i32.const	-150
	i32.lt_u
	i32.select
	end_function
	.section	.text.brick_color,"",@
	.hidden	brick_color
	.globl	brick_color
	.type	brick_color,@function
brick_color:
	.functype	brick_color (i32) -> (i32)
	local.get	0
	i32.const	brick_color.colors
	i32.add
	i32.load8_u	0
	end_function
	.section	.text.spark_radius,"",@
	.hidden	spark_radius
	.globl	spark_radius
	.type	spark_radius,@function
spark_radius:
	.functype	spark_radius (i32) -> (i32)
	local.get	0
	i32.const	spark_radius.radii
	i32.add
	i32.load8_u	0
	end_function
	.section	.text.start,"",@
	.hidden	start
	.globl	start
	.type	start,@function
start:
	.functype	start () -> ()
	i32.const	0
	i32.const	1056297
	i32.store	4
	i32.const	0
	i32.const	4242856
	i32.store	8
	i32.const	0
	i32.const	16754776
	i32.store	12
	i32.const	0
	i32.const	15986395
	i32.store	16
	call	reset
	end_function
	.section	.text.reset,"",@
	.type	reset,@function
reset:
	.functype	reset () -> ()
	i32.const	0
	i32.const	262143
	i32.store	bricks
	i32.const	0
	i32.const	68
	i32.store	paddle
	i32.const	0
	i32.const	3
	i32.store	lives
	i32.const	0
	i32.const	78
	i32.store	bx
	i32.const	0
	i32.const	137
	i32.store	by
	i32.const	0
	i32.const	0
	i32.store	mode
	i32.const	0
	i32.const	0
	i32.store	score
	i32.const	0
	i32.const	0
	i32.store	effect
	end_function
	.section	.text.update,"",@
	.hidden	update
	.globl	update
	.type	update,@function
update:
	.functype	update () -> ()
	.local  	i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32
	global.get	__stack_pointer
	i32.const	16
	i32.sub
	local.tee	0
	global.set	__stack_pointer
	i32.const	0
	i32.load8_u	22
	local.tee	1
	i32.const	1
	i32.and
	i32.eqz
	i32.const	0
	i32.load	previous
	i32.or
	local.set	2
	block
	block
	i32.const	0
	i32.load	mode
	local.tee	3
	i32.const	-2
	i32.and
	i32.const	2
	i32.ne
	br_if   	0                               # 0: down to label1
	local.get	2
	i32.const	1
	i32.and
	br_if   	1                               # 1: down to label0
	call	reset
	br      	1                               # 1: down to label0
.LBB5_3:
	end_block                               # label1:
	i32.const	0
	i32.const	0
	i32.load	paddle
	local.get	1
	i32.const	27
	i32.shl
	i32.const	31
	i32.shr_s
	local.get	1
	i32.const	5
	i32.shr_u
	i32.const	1
	i32.and
	i32.add
	i32.const	3
	i32.mul
	i32.add
	local.tee	4
	i32.const	4
	local.get	4
	i32.const	4
	i32.gt_s
	i32.select
	local.tee	4
	i32.const	132
	local.get	4
	i32.const	132
	i32.lt_s
	i32.select
	local.tee	5
	i32.store	paddle
	block
	i32.const	0
	i32.load	effect
	local.tee	4
	i32.eqz
	br_if   	0                               # 0: down to label2
	i32.const	0
	local.get	4
	i32.const	-1
	i32.add
	i32.store	effect
.LBB5_5:
	end_block                               # label2:
	block
	local.get	3
	br_if   	0                               # 0: down to label3
	i32.const	0
	i32.const	137
	i32.store	by
	i32.const	0
	i32.const	1
	i32.store	dx
	i32.const	0
	i32.const	-2
	i32.store	dy
	i32.const	0
	local.get	5
	i32.const	10
	i32.add
	i32.store	bx
	local.get	2
	i32.const	1
	i32.and
	br_if   	1                               # 1: down to label0
	i32.const	0
	i32.const	1
	i32.store	mode
	i32.const	480
	i32.const	4
	i32.const	35
	i32.const	0
	call	tone
	br      	1                               # 1: down to label0
.LBB5_8:
	end_block                               # label3:
	block
	i32.const	0
	i32.const	0
	i32.load	dx
	local.tee	2
	i32.sub
	local.get	2
	local.get	2
	i32.const	0
	i32.load	bx
	local.tee	5
	i32.add
	i32.const	-154
	i32.add
	i32.const	-150
	i32.lt_u
	i32.select
	local.tee	3
	local.get	2
	i32.eq
	br_if   	0                               # 0: down to label4
	i32.const	160
	i32.const	2
	i32.const	20
	i32.const	2
	call	tone
	i32.const	0
	i32.load	bx
	local.set	5
.LBB5_10:
	end_block                               # label4:
	i32.const	0
	local.get	3
	i32.store	dx
	block
	i32.const	0
	i32.load	dy
	local.tee	2
	i32.const	0
	i32.load	by
	local.tee	4
	i32.add
	local.tee	6
	i32.const	16
	i32.gt_s
	br_if   	0                               # 0: down to label5
	i32.const	0
	i32.const	0
	local.get	2
	i32.sub
	i32.store	dy
	i32.const	160
	i32.const	2
	i32.const	20
	i32.const	2
	call	tone
	local.get	4
	local.get	2
	i32.sub
	local.set	6
	i32.const	0
	i32.load	by
	local.set	4
	i32.const	0
	i32.load	dy
	local.set	2
.LBB5_12:
	end_block                               # label5:
	local.get	5
	local.get	3
	i32.add
	local.set	3
	block
	local.get	6
	i32.const	140
	i32.lt_s
	br_if   	0                               # 0: down to label6
	local.get	2
	i32.const	1
	i32.lt_s
	br_if   	0                               # 0: down to label6
	local.get	4
	i32.const	140
	i32.gt_s
	br_if   	0                               # 0: down to label6
	local.get	3
	i32.const	3
	i32.add
	i32.const	0
	i32.load	paddle
	local.tee	2
	i32.le_s
	br_if   	0                               # 0: down to label6
	local.get	3
	local.get	2
	i32.const	24
	i32.add
	i32.ge_s
	br_if   	0                               # 0: down to label6
	i32.const	0
	i32.const	-2
	i32.store	dy
	i32.const	0
	i32.const	-1
	i32.const	1
	local.get	3
	local.get	2
	i32.const	11
	i32.add
	i32.lt_s
	i32.select
	i32.store	dx
	i32.const	320
	i32.const	4
	i32.const	40
	i32.const	0
	call	tone
	local.get	4
	i32.const	-2
	i32.add
	local.set	6
.LBB5_18:
	end_block                               # label6:
	i32.const	0
	local.set	2
	i32.const	0
	i32.load	bricks
	local.set	5
.LBB5_19:
	loop    	                                # label7:
	block
	block
	local.get	2
	i32.const	18
	i32.eq
	br_if   	0                               # 0: down to label9
	i32.const	1
	local.get	2
	i32.shl
	local.tee	7
	local.get	5
	i32.and
	i32.eqz
	br_if   	1                               # 1: down to label8
	local.get	3
	local.get	2
	local.get	2
	i32.const	255
	i32.and
	i32.const	6
	i32.div_u
	local.tee	8
	i32.const	6
	i32.mul
	i32.sub
	i32.const	24
	i32.mul
	i32.const	248
	i32.and
	local.tee	4
	i32.const	31
	i32.add
	i32.ge_s
	br_if   	1                               # 1: down to label8
	local.get	3
	local.get	4
	i32.const	6
	i32.or
	i32.le_s
	br_if   	1                               # 1: down to label8
	local.get	6
	local.get	8
	i32.const	10
	i32.mul
	i32.const	254
	i32.and
	local.tee	8
	i32.const	37
	i32.add
	local.tee	9
	i32.ge_s
	br_if   	1                               # 1: down to label8
	local.get	6
	local.get	8
	i32.const	27
	i32.add
	local.tee	10
	i32.le_s
	br_if   	1                               # 1: down to label8
	i32.const	0
	local.get	7
	local.get	5
	i32.xor
	i32.store	bricks
	i32.const	0
	i32.const	0
	i32.load	score
	i32.const	1
	i32.add
	i32.store	score
	block
	block
	block
	i32.const	0
	i32.load	by
	local.tee	2
	local.get	10
	i32.le_s
	br_if   	0                               # 0: down to label12
	local.get	2
	local.get	9
	i32.lt_s
	br_if   	1                               # 1: down to label11
.LBB5_27:
	end_block                               # label12:
	i32.const	0
	i32.const	0
	i32.const	0
	i32.load	dy
	local.tee	5
	i32.sub
	i32.store	dy
	local.get	2
	local.get	5
	i32.sub
	local.set	6
	br      	1                               # 1: down to label10
.LBB5_28:
	end_block                               # label11:
	i32.const	0
	i32.const	0
	i32.const	0
	i32.load	dx
	local.tee	2
	i32.sub
	i32.store	dx
	i32.const	0
	i32.load	bx
	local.get	2
	i32.sub
	local.set	3
.LBB5_29:
	end_block                               # label10:
	i32.const	0
	i32.const	6
	i32.store	effect
	i32.const	0
	local.get	4
	i32.const	19
	i32.add
	i32.store	hit_x
	i32.const	0
	local.get	8
	i32.const	33
	i32.add
	i32.store	hit_y
	i32.const	660
	i32.const	5
	i32.const	40
	i32.const	1
	call	tone
	i32.const	0
	i32.load	bricks
	br_if   	0                               # 0: down to label9
	i32.const	0
	i32.const	2
	i32.store	mode
	i32.const	880
	i32.const	18
	i32.const	45
	i32.const	0
	call	tone
.LBB5_31:
	end_block                               # label9:
	i32.const	0
	local.get	6
	i32.store	by
	i32.const	0
	local.get	3
	i32.store	bx
	local.get	6
	i32.const	157
	i32.lt_s
	br_if   	2                               # 2: down to label0
	i32.const	0
	i32.const	0
	i32.load	lives
	i32.const	-1
	i32.add
	local.tee	2
	i32.store	lives
	i32.const	0
	i32.const	0
	i32.const	3
	local.get	2
	i32.select
	i32.store	mode
	block
	local.get	2
	i32.eqz
	br_if   	0                               # 0: down to label13
	i32.const	0
	i32.const	137
	i32.store	by
	i32.const	0
	i32.const	0
	i32.load	paddle
	i32.const	10
	i32.add
	i32.store	bx
.LBB5_34:
	end_block                               # label13:
	i32.const	110
	i32.const	12
	i32.const	45
	i32.const	2
	call	tone
	i32.const	0
	i32.load	lives
	br_if   	2                               # 2: down to label0
	i32.const	80
	i32.const	22
	i32.const	40
	i32.const	1
	call	tone
	br      	2                               # 2: down to label0
.LBB5_36:
	end_block                               # label8:
	local.get	2
	i32.const	1
	i32.add
	local.set	2
	br      	0                               # 0: up to label7
.LBB5_37:
	end_loop
	end_block                               # label0:
	i32.const	0
	local.get	1
	i32.store	previous
	i32.const	6
	i32.const	5
	i32.const	.L.str
	i32.const	1
	i32.const	1
	call	label
	i32.const	56
	i32.const	5
	i32.const	.L.str.1
	i32.const	1
	i32.const	3
	call	label
	local.get	0
	i32.const	0
	i32.store8	15
	local.get	0
	i32.const	0
	i32.load	score
	local.tee	2
	i32.const	10
	i32.div_s
	local.tee	3
	i32.const	48
	i32.add
	i32.store8	13
	local.get	0
	local.get	2
	local.get	3
	i32.const	10
	i32.mul
	i32.sub
	i32.const	48
	i32.add
	i32.store8	14
	i32.const	73
	i32.const	5
	local.get	0
	i32.const	13
	i32.add
	i32.const	1
	i32.const	2
	call	label
	i32.const	132
	local.set	3
	i32.const	0
	local.set	2
.LBB5_38:
	loop    	                                # label14:
	block
	local.get	2
	i32.const	3
	i32.ne
	br_if   	0                               # 0: down to label15
	i32.const	2
	i32.const	14
	i32.const	156
	i32.const	1
	i32.const	1
	call	box
	i32.const	2
	i32.const	15
	i32.const	1
	i32.const	142
	i32.const	1
	call	box
	i32.const	157
	i32.const	15
	i32.const	1
	i32.const	142
	i32.const	1
	call	box
	i32.const	0
	local.set	2
.LBB5_40:
	block
	block
	block
	loop    	                                # label19:
	block
	local.get	2
	i32.const	18
	i32.ne
	br_if   	0                               # 0: down to label20
	block
	i32.const	0
	i32.load	effect
	local.tee	2
	i32.eqz
	br_if   	0                               # 0: down to label21
	i32.const	0
	i32.load	hit_x
	local.get	2
	i32.const	spark_radius.radii
	i32.add
	i32.load8_u	0
	local.tee	2
	i32.sub
	i32.const	0
	i32.load	hit_y
	i32.const	2
	i32.const	1
	i32.const	3
	call	box
	local.get	2
	i32.const	0
	i32.load	hit_x
	i32.add
	i32.const	0
	i32.load	hit_y
	i32.const	2
	i32.const	1
	i32.const	3
	call	box
	i32.const	0
	i32.load	hit_x
	i32.const	0
	i32.load	hit_y
	local.get	2
	i32.sub
	i32.const	1
	i32.const	2
	i32.const	3
	call	box
	i32.const	0
	i32.load	hit_x
	local.get	2
	i32.const	0
	i32.load	hit_y
	i32.add
	i32.const	1
	i32.const	2
	i32.const	3
	call	box
.LBB5_43:
	end_block                               # label21:
	i32.const	0
	i32.load	paddle
	i32.const	143
	i32.const	24
	i32.const	3
	i32.const	1
	call	box
	i32.const	0
	i32.load	paddle
	i32.const	2
	i32.add
	i32.const	142
	i32.const	20
	i32.const	1
	i32.const	3
	call	box
	block
	i32.const	0
	i32.load	mode
	local.tee	2
	i32.const	1
	i32.gt_u
	br_if   	0                               # 0: down to label22
	i32.const	0
	i32.load	bx
	i32.const	0
	i32.load	by
	i32.const	3
	i32.const	3
	i32.const	3
	call	box
	i32.const	0
	i32.load	mode
	local.set	2
.LBB5_45:
	end_block                               # label22:
	i32.const	.L.str.2
	local.set	3
	local.get	2
	br_table 	{3, 4, 2}               # 4: down to label16
.LBB5_46:
	end_block                               # label20:
	block
	i32.const	0
	i32.load	bricks
	local.get	2
	i32.shr_u
	i32.const	1
	i32.and
	i32.eqz
	br_if   	0                               # 0: down to label23
	local.get	2
	local.get	2
	i32.const	255
	i32.and
	i32.const	6
	i32.div_u
	local.tee	3
	i32.const	6
	i32.mul
	i32.sub
	i32.const	24
	i32.mul
	i32.const	248
	i32.and
	local.tee	4
	i32.const	9
	i32.add
	local.get	3
	i32.const	10
	i32.mul
	i32.const	254
	i32.and
	local.tee	3
	i32.const	30
	i32.add
	i32.const	22
	i32.const	7
	local.get	2
	i32.const	brick_color.colors
	i32.add
	i32.load8_u	0
	call	box
	local.get	4
	i32.const	10
	i32.add
	local.get	3
	i32.const	31
	i32.add
	i32.const	4
	i32.const	1
	i32.const	3
	call	box
.LBB5_48:
	end_block                               # label23:
	local.get	2
	i32.const	1
	i32.add
	local.set	2
	br      	0                               # 0: up to label19
.LBB5_49:
	end_loop
	end_block                               # label18:
	i32.const	.L.str.3
	i32.const	.L.str.4
	local.get	2
	i32.const	2
	i32.eq
	i32.select
	local.set	3
.LBB5_50:
	end_block                               # label17:
	i32.const	33
	i32.const	73
	i32.const	94
	i32.const	31
	i32.const	0
	call	box
	i32.const	33
	i32.const	73
	i32.const	94
	i32.const	1
	i32.const	1
	call	box
	i32.const	33
	i32.const	103
	i32.const	94
	i32.const	1
	i32.const	1
	call	box
	i32.const	53
	i32.const	45
	local.get	2
	i32.const	2
	i32.eq
	i32.select
	i32.const	61
	local.get	2
	i32.select
	i32.const	79
	local.get	3
	i32.const	2
	i32.const	3
	call	label
	i32.const	61
	i32.const	65
	i32.const	0
	i32.load	mode
	local.tee	2
	i32.select
	i32.const	94
	i32.const	.L.str.6
	i32.const	.L.str.5
	local.get	2
	i32.select
	i32.const	1
	i32.const	2
	call	label
.LBB5_51:
	end_block                               # label16:
	local.get	0
	i32.const	16
	i32.add
	global.set	__stack_pointer
	return
.LBB5_52:
	end_block                               # label15:
	local.get	3
	i32.const	5
	i32.const	5
	i32.const	4
	i32.const	2
	i32.const	1
	local.get	2
	i32.const	0
	i32.load	lives
	i32.lt_s
	i32.select
	call	box
	local.get	3
	i32.const	7
	i32.add
	local.set	3
	local.get	2
	i32.const	1
	i32.add
	local.set	2
	br      	0                               # 0: up to label14
.LBB5_53:
	end_loop
	end_function
	.section	.text.label,"",@
	.type	label,@function
label:
	.functype	label (i32, i32, i32, i32, i32) -> ()
	.local  	i32, i32, i32, i32, i32
	local.get	3
	i32.const	2
	i32.shl
	local.set	5
.LBB6_1:
	block
	loop    	                                # label25:
	local.get	2
	i32.load8_u	0
	local.tee	6
	i32.eqz
	br_if   	1                               # 1: down to label24
	i32.const	letters
	local.set	7
	i32.const	-31
	local.set	8
.LBB6_3:
	block
	loop    	                                # label27:
	local.get	8
	i32.eqz
	br_if   	1                               # 1: down to label26
	block
	local.get	8
	i32.const	alphabet+31
	i32.add
	i32.load8_u	0
	local.get	6
	i32.eq
	br_if   	0                               # 0: down to label28
	local.get	8
	i32.const	1
	i32.add
	local.set	8
	local.get	7
	i32.const	2
	i32.add
	local.set	7
	br      	1                               # 1: up to label27
.LBB6_6:
	end_block                               # label28:
	end_loop
	local.get	7
	i32.load16_u	0
	local.set	9
	i32.const	0
	local.set	8
	i32.const	14
	local.set	7
.LBB6_7:
	loop    	                                # label29:
	local.get	8
	i32.const	15
	i32.eq
	br_if   	1                               # 1: down to label26
	block
	local.get	9
	local.get	7
	i32.shr_u
	i32.const	1
	i32.and
	i32.eqz
	br_if   	0                               # 0: down to label30
	local.get	8
	local.get	8
	i32.const	255
	i32.and
	i32.const	3
	i32.div_u
	local.tee	6
	i32.const	3
	i32.mul
	i32.sub
	i32.const	255
	i32.and
	local.get	3
	i32.mul
	local.get	0
	i32.add
	local.get	6
	local.get	3
	i32.mul
	local.get	1
	i32.add
	local.get	3
	local.get	3
	local.get	4
	call	box
.LBB6_10:
	end_block                               # label30:
	local.get	7
	i32.const	-1
	i32.add
	local.set	7
	local.get	8
	i32.const	1
	i32.add
	local.set	8
	br      	0                               # 0: up to label29
.LBB6_11:
	end_loop
	end_block                               # label26:
	local.get	0
	local.get	5
	i32.add
	local.set	0
	local.get	2
	i32.const	1
	i32.add
	local.set	2
	br      	0                               # 0: up to label25
.LBB6_12:
	end_loop
	end_block                               # label24:
	end_function
	.section	.text.box,"",@
	.type	box,@function
box:
	.functype	box (i32, i32, i32, i32, i32) -> ()
	.local  	i32, i32, i32, i32, i32, i32
	local.get	1
	local.get	3
	local.get	1
	i32.add
	local.tee	3
	local.get	1
	local.get	3
	i32.gt_s
	i32.select
	local.set	5
	local.get	0
	local.get	2
	local.get	0
	i32.add
	local.tee	3
	local.get	0
	local.get	3
	i32.gt_s
	i32.select
	local.set	6
	local.get	0
	i32.const	1
	i32.shl
	local.set	7
.LBB7_1:
	block
	loop    	                                # label32:
	local.get	1
	local.get	5
	i32.eq
	br_if   	1                               # 1: down to label31
	local.get	1
	i32.const	40
	i32.mul
	i32.const	160
	i32.add
	local.set	8
	local.get	1
	i32.const	159
	i32.gt_u
	local.set	9
	local.get	7
	local.set	2
	local.get	0
	local.set	3
.LBB7_3:
	loop    	                                # label33:
	block
	local.get	6
	local.get	3
	i32.ne
	br_if   	0                               # 0: down to label34
	local.get	1
	i32.const	1
	i32.add
	local.set	1
	br      	2                               # 2: up to label32
.LBB7_5:
	end_block                               # label34:
	block
	local.get	9
	br_if   	0                               # 0: down to label35
	local.get	3
	i32.const	159
	i32.gt_u
	br_if   	0                               # 0: down to label35
	local.get	8
	local.get	3
	i32.const	2
	i32.shr_u
	i32.add
	local.tee	10
	local.get	10
	i32.load8_u	0
	i32.const	3
	local.get	2
	i32.const	6
	i32.and
	local.tee	10
	i32.shl
	i32.const	-1
	i32.xor
	i32.and
	local.get	4
	local.get	10
	i32.shl
	i32.or
	i32.store8	0
.LBB7_8:
	end_block                               # label35:
	local.get	2
	i32.const	2
	i32.add
	local.set	2
	local.get	3
	i32.const	1
	i32.add
	local.set	3
	br      	0                               # 0: up to label33
.LBB7_9:
	end_loop
	end_loop
	end_block                               # label31:
	end_function
	.type	brick_color.colors,@object
	.section	.rodata.brick_color.colors,"",@
	.p2align	4, 0x0
brick_color.colors:
	.ascii	"\001\002\001\002\001\002\002\001\002\001\002\001\001\002\001\002\001\002"
	.size	brick_color.colors, 18
	.type	spark_radius.radii,@object
	.section	.rodata.spark_radius.radii,"",@
spark_radius.radii:
	.ascii	"\000\007\006\005\004\003\002"
	.size	spark_radius.radii, 7
	.type	previous,@object
	.section	.bss.previous,"",@
	.p2align	2, 0x0
previous:
	.int32	0
	.size	previous, 4
	.type	bricks,@object
	.section	.bss.bricks,"",@
	.p2align	2, 0x0
bricks:
	.int32	0
	.size	bricks, 4
	.type	mode,@object
	.section	.bss.mode,"",@
	.p2align	2, 0x0
mode:
	.int32	0
	.size	mode, 4
	.type	paddle,@object
	.section	.bss.paddle,"",@
	.p2align	2, 0x0
paddle:
	.int32	0
	.size	paddle, 4
	.type	lives,@object
	.section	.bss.lives,"",@
	.p2align	2, 0x0
lives:
	.int32	0
	.size	lives, 4
	.type	score,@object
	.section	.bss.score,"",@
	.p2align	2, 0x0
score:
	.int32	0
	.size	score, 4
	.type	effect,@object
	.section	.bss.effect,"",@
	.p2align	2, 0x0
effect:
	.int32	0
	.size	effect, 4
	.type	bx,@object
	.section	.bss.bx,"",@
	.p2align	2, 0x0
bx:
	.int32	0
	.size	bx, 4
	.type	by,@object
	.section	.bss.by,"",@
	.p2align	2, 0x0
by:
	.int32	0
	.size	by, 4
	.type	dx,@object
	.section	.bss.dx,"",@
	.p2align	2, 0x0
dx:
	.int32	0
	.size	dx, 4
	.type	dy,@object
	.section	.bss.dy,"",@
	.p2align	2, 0x0
dy:
	.int32	0
	.size	dy, 4
	.type	hit_x,@object
	.section	.bss.hit_x,"",@
	.p2align	2, 0x0
hit_x:
	.int32	0
	.size	hit_x, 4
	.type	hit_y,@object
	.section	.bss.hit_y,"",@
	.p2align	2, 0x0
hit_y:
	.int32	0
	.size	hit_y, 4
	.type	.L.str,@object
	.section	.rodata..L.str,"S",@
.L.str:
	.asciz	"FOLD"
	.size	.L.str, 5
	.type	.L.str.1,@object
	.section	.rodata..L.str.1,"S",@
.L.str.1:
	.asciz	"PTS"
	.size	.L.str.1, 4
	.type	.L.str.2,@object
	.section	.rodata..L.str.2,"S",@
.L.str.2:
	.asciz	"READY"
	.size	.L.str.2, 6
	.type	.L.str.3,@object
	.section	.rodata..L.str.3,"S",@
.L.str.3:
	.asciz	"CLEARED"
	.size	.L.str.3, 8
	.type	.L.str.4,@object
	.section	.rodata..L.str.4,"S",@
.L.str.4:
	.asciz	"GAME OVER"
	.size	.L.str.4, 10
	.type	.L.str.5,@object
	.section	.rodata..L.str.5,"S",@
.L.str.5:
	.asciz	"X  SERVE"
	.size	.L.str.5, 9
	.type	.L.str.6,@object
	.section	.rodata..L.str.6,"S",@
.L.str.6:
	.asciz	"X  REPLAY"
	.size	.L.str.6, 10
	.type	alphabet,@object
	.section	.rodata.alphabet,"S",@
	.p2align	4, 0x0
alphabet:
	.asciz	"0123456789ACDEFGILMNOPRSTUVWX Y"
	.size	alphabet, 32
	.type	letters,@object
	.section	.rodata.letters,"",@
	.p2align	4, 0x0
letters:
	.int16	31599
	.int16	11415
	.int16	29671
	.int16	29647
	.int16	23497
	.int16	31183
	.int16	31215
	.int16	29257
	.int16	31727
	.int16	31695
	.int16	11245
	.int16	31015
	.int16	27502
	.int16	31143
	.int16	31140
	.int16	31087
	.int16	29847
	.int16	18727
	.int16	24429
	.int16	23405
	.int16	31599
	.int16	31716
	.int16	27565
	.int16	31183
	.int16	29842
	.int16	23407
	.int16	23402
	.int16	23421
	.int16	23213
	.int16	0
	.int16	23186
	.size	letters, 62
