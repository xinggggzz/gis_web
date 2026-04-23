"""生成样本口述史 XLSX 数据"""
import pandas as pd
from pathlib import Path

DATA_DIR = Path(__file__).parent / "data"
DATA_DIR.mkdir(exist_ok=True)

records = [
    # ========== 徐州段 ==========
    {"map_id":"segment_xuzhou","title":"微山湖畔的船工岁月","interviewee":"李洪福","interviewer":"王晓明","interview_date":"2024-03-15","content":"我十六岁就跟着父亲在微山湖到徐州这段运河上跑船。那时候运的最多的是煤炭，从微山湖装上船，顺着不牢河一路运到徐州城里。冬天河面结冰的时候最苦，要拿铁棍子砸冰开路，手都冻裂了。但是运河养活了我们一大家子人，我对它有感情。","lat":34.35,"lng":117.10,"media_url":"","category":"航运记忆"},
    {"map_id":"segment_xuzhou","title":"中运河边的渔鼓说唱","interviewee":"赵玉兰","interviewer":"张小芳","interview_date":"2024-05-20","content":"我奶奶是唱渔鼓的，运河边上的人都爱听。渔鼓用竹筒和鱼皮做的，声音嗡嗡的，唱的都是运河上的故事，什么杨家将啊，薛仁贵啊。后来年轻人不听了，会唱的人越来越少。我现在把奶奶教我的三十多个曲目都录了下来，不能让它失传。","lat":34.26,"lng":117.26,"media_url":"","category":"非遗技艺"},
    {"map_id":"segment_xuzhou","title":"窑湾古镇的酱油坊","interviewee":"马德生","interviewer":"王晓明","interview_date":"2024-04-10","content":"窑湾的酱油是出了名的，我们家从清朝就开始做酱油。运河水质好，做出来的酱油特别鲜。以前靠运河运输，把酱油卖到南京、扬州去。现在虽然不走水路了，但制作工艺一点没变，还是用老法子晒缸发酵。","lat":34.20,"lng":117.42,"media_url":"","category":"非遗技艺"},

    # ========== 宿迁段 ==========
    {"map_id":"segment_suqian","title":"皂河龙王庙会的记忆","interviewee":"刘桂花","interviewer":"陈昊","interview_date":"2024-06-08","content":"每年正月初九龙王庙会，整个皂河镇热闹得像过年。运河边上搭戏台，唱淮海戏，卖糖人的、捏面人的，还有踩高跷的。我小时候最喜欢看舞龙，两条龙在运河边上飞舞，锣鼓震天。这个传统到现在都没断过。","lat":34.04,"lng":117.94,"media_url":"","category":"民俗生活"},
    {"map_id":"segment_suqian","title":"运河船闸管理员的三十年","interviewee":"孙建国","interviewer":"陈昊","interview_date":"2024-07-12","content":"我在宿迁船闸工作了三十年，从手摇绞盘到电动闸门，见证了运河航运的现代化。最忙的时候一天过闸七八十条船，从早忙到晚。现在的船越来越大，最大的能装三千吨，和我刚工作时候的小木船比，完全不一样了。","lat":33.96,"lng":118.00,"media_url":"","category":"水利工程"},

    # ========== 淮安段 ==========
    {"map_id":"segment_huaian","title":"清口枢纽的治水智慧","interviewee":"周明德","interviewer":"李婷","interview_date":"2024-04-22","content":"清口是黄河、淮河、运河交汇的地方，治水最难的就在这里。我爷爷是清口的水利工人，他说以前黄河发大水，整个清口都淹了，运河也不能通航。后来建了一系列的堤坝和减水闸，才把水治住。这里面的工程智慧，现代人都佩服。","lat":33.62,"lng":119.05,"media_url":"","category":"水利工程"},
    {"map_id":"segment_huaian","title":"淮扬菜与运河的不解之缘","interviewee":"陈玉芬","interviewer":"李婷","interview_date":"2024-05-18","content":"淮扬菜能成为四大菜系之一，和运河分不开。以前南来北往的客商在淮安歇脚，要求高，厨师就得变着法子做菜。我们家三代做淮扬菜，蟹粉狮子头、软兜长鱼，都是运河边上的食材做的。河里的鱼虾，田里的菜蔬，最新鲜的才能做出最好的菜。","lat":33.60,"lng":118.92,"media_url":"","category":"民俗生活"},
    {"map_id":"segment_huaian","title":"里运河边的童年时光","interviewee":"张秀英","interviewer":"王阳","interview_date":"2024-08-05","content":"小时候住在里运河边上，夏天天一黑，大人小孩都到河边乘凉。男孩子在河里游泳摸鱼，女孩子坐在石阶上看星星。运河里的水那时候清得很，能看到河底的石头。河上偶尔过来一条船，撑船人唱着号子，声音在水面上传得很远。","lat":33.56,"lng":119.03,"media_url":"","category":"民俗生活"},

    # ========== 扬州段 ==========
    {"map_id":"segment_yangzhou","title":"邗沟寻根：大运河的起点","interviewee":"吴志强","interviewer":"林小雨","interview_date":"2024-03-28","content":"扬州是大运河的原点，公元前486年吴王夫差开凿邗沟，连接长江和淮河。我是扬州文史研究者，花了二十年研究邗沟故道。很多人不知道，现在扬州城里很多河道，都是古邗沟的遗迹。保护这些遗迹，就是保护中华文明的根。","lat":32.40,"lng":119.43,"media_url":"","category":"航运记忆"},
    {"map_id":"segment_yangzhou","title":"扬州漆器的运河传承","interviewee":"王秀珍","interviewer":"林小雨","interview_date":"2024-06-15","content":"扬州漆器有两千多年历史了，靠运河运到全国各地。我做了四十年漆器，最拿手的是点螺工艺，把螺片一片片贴在漆面上，做出山水花鸟来。一件好的漆器要做半年，工序有几十道。现在这门手艺列入了国家级非遗。","lat":32.42,"lng":119.42,"media_url":"","category":"非遗技艺"},
    {"map_id":"segment_yangzhou","title":"高邮鸭蛋的运河故事","interviewee":"秦大宝","interviewer":"陈昊","interview_date":"2024-09-03","content":"汪曾祺先生写过高邮的咸鸭蛋，'筷子头一扎下去，吱——红油就冒出来了'。高邮湖紧挨着运河，湖里的麻鸭吃鱼虾长大，下的蛋黄特别红。我们家腌鸭蛋腌了五代人，用的是运河边的黄泥和粗盐，这个配方从来没变过。","lat":32.78,"lng":119.44,"media_url":"","category":"民俗生活"},
    {"map_id":"segment_yangzhou","title":"邵伯船闸群的前世今生","interviewee":"何维民","interviewer":"林小雨","interview_date":"2024-04-30","content":"邵伯船闸始建于东晋，到现在有一千六百多年历史了。现在的邵伯船闸群有三座闸，最大的能通过两千吨级船舶。我在船闸工作了二十五年，每天看着大大小小的船过闸，运煤的、运沙的、运集装箱的，运河上的繁忙一点没减少。","lat":32.73,"lng":119.36,"media_url":"","category":"水利工程"},

    # ========== 镇江段 ==========
    {"map_id":"segment_zhenjiang","title":"谏壁船闸的日与夜","interviewee":"钱国华","interviewer":"周宁","interview_date":"2024-05-25","content":"谏壁船闸是京杭运河进入长江的咽喉要道，每天过闸的船有上百条。大雾天气最紧张，船看不见路，全靠我们用雷达和对讲机指挥。有一次大雾连续三天，闸外排了两百多条船，我们三班倒不停地放闸。","lat":32.25,"lng":119.53,"media_url":"","category":"水利工程"},
    {"map_id":"segment_zhenjiang","title":"运河边的镇江锅盖面","interviewee":"李翠萍","interviewer":"周宁","interview_date":"2024-06-20","content":"镇江锅盖面的特点是大锅里放个小锅盖，面在锅盖下面煮，这样煮出来的面特别劲道。我家在运河边上开了三十年面馆，用的是运河水和的面。以前跑船的人到镇江，第一件事就是来碗锅盖面，热乎乎地吃完再走。","lat":32.20,"lng":119.56,"media_url":"","category":"民俗生活"},

    # ========== 常州段 ==========
    {"map_id":"segment_changzhou","title":"青果巷里的梳篦传奇","interviewee":"范彩霞","interviewer":"郑小龙","interview_date":"2024-07-08","content":"常州的梳篦从隋朝就有了，和运河一起发展起来的。青果巷是老手艺人聚集的地方，我师傅做了一辈子梳篦，一把黄杨木梳要经过二十八道工序。运河把常州梳篦带到了全国，'宫梳名篦'是给皇宫做的贡品。我现在在教年轻人这门手艺。","lat":31.78,"lng":120.02,"media_url":"","category":"非遗技艺"},
    {"map_id":"segment_changzhou","title":"大运河常州段的变迁","interviewee":"顾伟","interviewer":"郑小龙","interview_date":"2024-08-15","content":"我是常州的老居民，从小在运河边上长大。以前运河两岸都是工厂，纺织厂、化工厂，河水都变色了。这些年政府花大力气整治，工厂搬走了，河水变清了，两岸建了公园和绿道。现在每天傍晚很多人在运河边散步，和我小时候的场景又接上了。","lat":31.82,"lng":119.95,"media_url":"","category":"民俗生活"},

    # ========== 无锡段 ==========
    {"map_id":"segment_wuxi","title":"清名桥下的评弹声","interviewee":"沈月英","interviewer":"何敏","interview_date":"2024-04-18","content":"清名桥是无锡运河上最美的古桥，晚上灯一亮，桥和水里的倒影连成一个圆，特别好看。我在清名桥边上的茶馆说了三十年评弹，《珍珠塔》《玉蜻蜓》，都是运河边上的故事。现在游客多了，我每天下午说两场，让更多人听到这门艺术。","lat":31.56,"lng":120.31,"media_url":"","category":"非遗技艺"},
    {"map_id":"segment_wuxi","title":"运河米市的黄金时代","interviewee":"杨德才","interviewer":"何敏","interview_date":"2024-05-30","content":"无锡是四大米市之首，全靠运河。我爷爷在北塘开米行，运河上的粮船从湖南、安徽过来，在无锡卸货交易。最热闹的时候，运河两岸全是米行和粮仓，堆得像小山一样。米市的繁荣带动了无锡的工商业，可以说没有运河就没有今天的无锡。","lat":31.60,"lng":120.30,"media_url":"","category":"航运记忆"},
    {"map_id":"segment_wuxi","title":"惠山泥人的运河之旅","interviewee":"周建军","interviewer":"何敏","interview_date":"2024-09-12","content":"惠山泥人是无锡的老手艺了，大阿福是最出名的。我捏泥人捏了四十年，用的是惠山脚下的黑泥。以前泥人做好了，用小船沿运河运到苏州、上海去卖。我最得意的作品是一组运河风情系列，把跑船、打鱼、织布这些场景都做成了泥人。","lat":31.58,"lng":120.33,"media_url":"","category":"非遗技艺"},

    # ========== 苏州段 ==========
    {"map_id":"segment_suzhou","title":"盘门三景的守望者","interviewee":"陆文清","interviewer":"苏雅","interview_date":"2024-03-20","content":"盘门是苏州古城唯一保存完好的水陆城门，我在盘门景区做讲解员已经十五年了。每次给游客讲解，我都会说这座城门见证了两千五百年的历史，运河从城门下流过，连接着苏州和外面的世界。保护好盘门，就是保护苏州的根。","lat":31.29,"lng":120.61,"media_url":"","category":"航运记忆"},
    {"map_id":"segment_suzhou","title":"苏州缂丝的经纬人生","interviewee":"朱凤英","interviewer":"苏雅","interview_date":"2024-06-28","content":"缂丝是苏州最精细的丝织工艺，一寸缂丝一寸金。我从十八岁学缂丝，到现在六十二岁，一辈子就做这一件事。以前缂丝通过运河运往京城，是皇家御用的。现在我带了八个徒弟，最年轻的才二十岁，希望这门手艺能传下去。","lat":31.32,"lng":120.58,"media_url":"","category":"非遗技艺"},
    {"map_id":"segment_suzhou","title":"运河上的评弹往事","interviewee":"王丽华","interviewer":"苏雅","interview_date":"2024-08-22","content":"以前苏州的评弹艺人要出码头，就是坐运河上的船到各地演出。从苏州到常熟、到无锡、到常州，一路走一路唱。船上就是舞台，两岸的人搬了凳子坐着听。我母亲就是这样唱出来的，她说运河上的评弹声是最好听的。","lat":31.35,"lng":120.56,"media_url":"","category":"非遗技艺"},

    # ========== 遗产点位 ==========
    {"map_id":"point_qingkou","title":"清口枢纽考古纪实","interviewee":"刘明华","interviewer":"王阳","interview_date":"2024-10-05","content":"2007年我参与了清口枢纽的考古发掘工作。在地下三米处，我们发现了明代的木桩和石料，这些都是当年修建减水闸时留下的。最让我激动的是找到了一块刻有'永乐十五年'字样的石碑，证实了清口枢纽的修建年代。这些发现为大运河申遗提供了重要证据。","lat":33.62,"lng":119.05,"media_url":"","category":"水利工程"},

    {"map_id":"point_shaobo","title":"邵伯老街的烟火气","interviewee":"赵玉龙","interviewer":"林小雨","interview_date":"2024-07-20","content":"邵伯老街不长，从头走到尾就十分钟。但这条街上有我所有的回忆：王记的饺面，李家的香干，还有巷口修伞的老何。运河就在街后面，涨水的时候能听到水拍石岸的声音。现在老街修缮了，游客多了，但我最怀念的还是小时候那个安安静静的邵伯。","lat":32.73,"lng":119.36,"media_url":"","category":"民俗生活"},

    {"map_id":"point_gaoyou","title":"盂城驿的驿马铃声","interviewee":"秦文斌","interviewer":"陈昊","interview_date":"2024-09-18","content":"盂城驿是全国最大的古代驿站，明朝时候这里有驿马六十多匹，驿夫上百人。公文从北京发出，沿着运河一站站传递，到高邮换马换人继续走。我爷爷给我讲过，以前驿站门口日夜都有马在等候，铃铛声昼夜不停，'八百里加急'就是从这里过的。","lat":32.78,"lng":119.44,"media_url":"","category":"航运记忆"},

    {"map_id":"point_huaian_lock","title":"清江大闸的百年沧桑","interviewee":"陈德明","interviewer":"李婷","interview_date":"2024-11-02","content":"清江大闸建于明朝永乐年间，是调节运河水位的关键设施。我父亲是闸工，我从小就在大闸边长大。父亲说管闸是良心活，水放多了下游淹田，放少了船过不去。每到汛期，他整夜守在闸上不敢合眼。这座大闸用了六百年，养活了运河两岸无数人。","lat":33.58,"lng":119.01,"media_url":"","category":"水利工程"},

    {"map_id":"point_wuxi_qingming","title":"清名桥畔的丝绸记忆","interviewee":"钱慧君","interviewer":"何敏","interview_date":"2024-10-28","content":"清名桥这一带以前全是丝绸作坊，机杼声从早响到晚。我家就在桥东边，开了一间织绸坊，织的是提花绸，运河上的船把绸缎运到上海，再出口到海外。现在织坊没有了，变成了文化展馆，但我还保留着一台老织机，偶尔织两匹给家人做衣服。","lat":31.56,"lng":120.31,"media_url":"","category":"非遗技艺"},

    {"map_id":"point_suzhou_panmen","title":"盘门水关的摆渡人","interviewee":"陆阿根","interviewer":"苏雅","interview_date":"2024-12-10","content":"我父亲是盘门水关的摆渡人，每天摇着小船载人过运河。那时候没有桥，过河全靠摆渡。运河上大船小船来来往往，父亲的小船在大船缝隙里穿梭，从来没出过事。他摆了四十年渡，手上的茧比船板还厚。后来建了桥，摆渡没有了，父亲就天天去盘门城墙上坐着，望着运河发呆。","lat":31.29,"lng":120.61,"media_url":"","category":"航运记忆"}
]

df = pd.DataFrame(records)
output_path = DATA_DIR / "oral_histories.xlsx"
df.to_excel(output_path, index=False, engine="openpyxl")
print(f"✅ 已生成 {len(df)} 条样本口述史数据 → {output_path}")
print(f"   涵盖 map_id: {df['map_id'].nunique()} 个")
print(f"   分类统计:\n{df['category'].value_counts().to_string()}")
